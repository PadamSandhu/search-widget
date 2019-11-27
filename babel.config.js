module.exports = function(api) {
  const isTest = api.env('test');
  return {
    presets: [
      [
        '@babel/preset-env',
        isTest
          ? { targets: { node: 'current' } }
          : { targets: '> 0.25%, not dead', modules: false }
      ],
      '@babel/preset-react'
    ]
  };
};
