const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');
module.exports = defineConfig([expo, { ignores:['dist/**','test/**'] }, {files:['src/session/client.js'],languageOptions:{globals:{module:'readonly',require:'readonly'}}}]);
