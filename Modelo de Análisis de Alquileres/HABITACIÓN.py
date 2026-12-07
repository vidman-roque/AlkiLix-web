#!/usr/bin/python
# -*- coding: utf-8 -*-

class HABITACIÓN:
    def __init__(self):
        self.numero = None
        self.ubicacion = None
        self.precioMensual = None
        self.estado = None

    def estaDisponible(self, ):
        """Verificar si la habitación se puede alquilar."""
        pass

    def actualizarPrecio(self, nuevoPrecio):
        """Cambiar el precio mensual."""
        pass

    def cambiarEstado(self, nuevoEstado):
        """Actualizar su disponibilidad u ocupación."""
        pass
