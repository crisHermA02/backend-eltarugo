const express = require('express');
const { retorno } = require('../controllers/webpay.controller');

const enrutador = express.Router();

enrutador.route('/retorno').get(retorno).post(retorno);

module.exports = enrutador;
