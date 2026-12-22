package ir.meligpt.app;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private boolean downloading = false;

    private Set<String> certificates(PackageInfo info) {
        Set<String> result = new HashSet<>();
        Signature[] signatures = Build.VERSION.SDK_INT >= 28 && info.signingInfo != null
            ? info.signingInfo.getApkContentsSigners() : info.signatures;
        if (signatures != null) for (Signature signature : signatures)
            result.add(Base64.encodeToString(signature.toByteArray(), Base64.NO_WRAP));
        return result;
    }
    private long version(PackageInfo info) {
        return Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
    }
    private HttpURLConnection downloadConnection(URL url) throws Exception {
        for (int redirects = 0; redirects < 6; redirects++) {
            String host = url.getHost();
            if (!url.getProtocol().equals("https") || !(host.equals("github.com") || host.endsWith(".githubusercontent.com")))
                throw new SecurityException("Untrusted update host");
            HttpURLConnection connection = (HttpURLConnection) url.openConnection();
            connection.setConnectTimeout(20000); connection.setReadTimeout(30000);
            connection.setInstanceFollowRedirects(false);
            int status = connection.getResponseCode();
            if (status >= 300 && status < 400) {
                String location = connection.getHeaderField("Location"); connection.disconnect();
                if (location == null) throw new IllegalStateException("Missing redirect");
                url = new URL(url, location); continue;
            }
            if (status != 200) { connection.disconnect(); throw new IllegalStateException("Update download unavailable"); }
            return connection;
        }
        throw new IllegalStateException("Too many redirects");
    }
    @PluginMethod
    public synchronized void install(PluginCall call) {
        String source = call.getString("url");
        if (source == null || !source.matches("https://github\\.com/mehdimohamadibi-glitch/SepidGPT/releases/download/v[0-9]+\\.[0-9]+\\.[0-9]+/SepidGPT-Android\\.apk")) {
            call.reject("Untrusted update URL"); return;
        }
        if (downloading) { call.reject("An update is already being downloaded"); return; }
        if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
            getActivity().runOnUiThread(() -> {
                Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
                getActivity().startActivity(settings);
                call.reject("Allow installation from SepidGPT in system settings, then retry.");
            });
            return;
        }
        downloading = true;
        worker.execute(() -> {
            File apk = new File(getContext().getCacheDir(), "sepidgpt-update.apk");
            try {
                HttpURLConnection connection = downloadConnection(new URL(source));
                try (InputStream input = connection.getInputStream(); FileOutputStream output = new FileOutputStream(apk)) {
                    byte[] buffer = new byte[32768]; int count; long total = 0;
                    while ((count = input.read(buffer)) != -1) {
                        total += count;
                        if (total > 100L * 1024 * 1024) throw new IllegalStateException("Update exceeds size limit");
                        output.write(buffer, 0, count);
                    }
                } finally { connection.disconnect(); }
                PackageManager manager = getContext().getPackageManager();
                int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
                PackageInfo installed = manager.getPackageInfo(getContext().getPackageName(), flags);
                PackageInfo candidate = manager.getPackageArchiveInfo(apk.getAbsolutePath(), flags);
                if (candidate == null || !candidate.packageName.equals(installed.packageName) || version(candidate) <= version(installed)
                    || certificates(candidate).isEmpty() || !certificates(candidate).equals(certificates(installed)))
                    throw new SecurityException("APK identity, version or signing certificate does not match");
                getActivity().runOnUiThread(() -> {
                    try {
                        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                        Intent intent = new Intent(Intent.ACTION_VIEW);
                        intent.setDataAndType(uri, "application/vnd.android.package-archive");
                        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        getActivity().startActivity(intent); call.resolve();
                    } catch (Exception error) { call.reject("Could not open Android package installer"); }
                });
            } catch (Exception error) {
                apk.delete(); call.reject("Update download or verification failed. Please retry.");
            } finally { synchronized (this) { downloading = false; } }
        });
    }
    @Override
    protected void handleOnDestroy() { worker.shutdownNow(); }
}
