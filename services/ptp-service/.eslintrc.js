const fs = require('fs');
const path = require('path');

const parentConfig = path.join(__dirname, '../../.eslintrc.cjs');
const extendsPath = fs.existsSync(parentConfig) ? '../../.eslintrc.cjs' : './.eslintrc.cjs';

module.exports = {
  extends: extendsPath,
  parserOptions: {
    project: 'tsconfig.json',
    tsconfigRootDir: __dirname,
    sourceType: 'module',
  },
};