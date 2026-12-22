module.exports = {
  plugins: [
    require('tailwindcss'),
    require('autoprefixer'),
    {
      postcssPlugin: 'woff2-only',
      Once(root) {
        root.walkDecls('src', (declaration) => {
          const woff2 = declaration.value.match(/url\([^)]*\.woff2[^)]*\)\s*format\(['"]?woff2['"]?\)/);
          if (woff2) declaration.value = woff2[0];
        });
      }
    }
  ]
};
