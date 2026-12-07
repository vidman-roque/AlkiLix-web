#!/usr/bin/python
# -*- coding: utf-8 -*-

class ALQUILER:
    def __init__(self):
        self.fechaInicio = None
        self.fechaVencimiento = None
        self.montoMensual = None
        self.montoGarantia = None
        self.estado = None

    def validarFechas(self, ):
        """Comprobar fechas de inicio y vencimiento."""
        pass

    def estaVigente(self, fecha):
        """Comprobar la vigencia del alquiler."""
        pass

    def finalizarAlquiler(self, ):
        """Cambiar el estado a finalizado."""
        pass
