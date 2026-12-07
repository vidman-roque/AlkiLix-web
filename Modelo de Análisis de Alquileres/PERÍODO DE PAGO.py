#!/usr/bin/python
# -*- coding: utf-8 -*-

class PERÍODO_DE_PAGO:
    def __init__(self):
        self.periodo = None
        self.fechaVencimiento = None
        self.montoPeriodo = None
        self.estado = None

    def estaVencido(self, fecha):
        """Verificar si venció la fecha de pago."""
        pass

    def calcularSaldo(self, totalPagado):
        """Obtener el monto pendiente del período."""
        pass

    def actualizarEstado(self, nuevoEstado):
        """Actualizar el estado del período."""
        pass
