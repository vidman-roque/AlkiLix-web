#!/usr/bin/python
# -*- coding: utf-8 -*-

class USUARIO:
    def __init__(self):
        self.nombreUsuario = None
        self.contrasena = None
        self.rol = None
        self.estado = None

    def validarAcceso(self, contrasena):
        """Comprobar credenciales para el acceso."""
        pass

    def tienePermiso(self, accion):
        """Verificar los permisos de acuerdo con el rol."""
        pass

    def cambiarEstado(self, nuevoEstado):
        """Actualizar el estado de la cuenta."""
        pass
