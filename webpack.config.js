const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

module.exports = (env, argv) => {
  const isProduction = Boolean(argv && argv.mode === 'production');

  return {
    entry: './src/index.js',
    output: {
      path: path.resolve(__dirname, 'build'),
      filename: isProduction
        ? 'static/js/[name].[chunkhash:8].js'
        : 'static/js/bundle.js',
      hashFunction: 'sha256',
      publicPath: '/'
    },
    module: {
      rules: [
        {
          test: /\.jsx?$/,
          exclude: /node_modules/,
          use: 'babel-loader'
        },
        {
          test: /\.css$/,
          use: [
            isProduction ? MiniCssExtractPlugin.loader : 'style-loader',
            'css-loader'
          ]
        }
      ]
    },
    resolve: {
      extensions: ['.js', '.jsx']
    },
    devServer: {
      contentBase: path.resolve(__dirname, 'public'),
      historyApiFallback: true,
      port: 3000
    },
    plugins: [
      new HtmlWebpackPlugin({
        template: './public/index.html'
      })
    ].concat(
      isProduction
        ? [
            new MiniCssExtractPlugin({
              filename: 'static/css/[name].css'
            })
          ]
        : []
    )
  };
};
