#!/usr/bin/python
# -*- coding: utf-8 -*-

class COMPROBANTE_DE_PAGO:
    def __init__(self):
        self.tipo = None
        self.serie = None
        self.numeroCorrelativo = None
        self.fechaEmision = None
        self.montoTotal = None
        self.impuesto = None
        self.documentoTributario = None
        self.razonSocial = None

    def calcularTotal(self, ):
        """Obtener el monto total consignado."""
        pass

    def obtenerNumero(self, ):
        """Construir el identificador de serie y número."""
        pass
