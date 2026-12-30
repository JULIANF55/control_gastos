# Control de Gastos — JFinanzas

Aplicación de finanzas personales **100% offline / local** (Android con Capacitor 8 + SQLite y versión web pública en GitHub Pages).

- **Página web (solo finanzas personales, sin módulo de emprendimiento):** [https://julianf55.github.io/control_gastos/](https://julianf55.github.io/control_gastos/)

## Características de la versión web

- **Cuentas:** saldo total, disponible, CDTs, tarjetas de crédito y transferencias entre cuentas.
- **Movimientos:** registro rápido de gastos e ingresos, calendario mensual, próximos pagos (con doble fecha al pagar antes sin duplicar) y presupuesto visual (*Planeado vs Gastado* ordenado por fecha).
- **Metas:** seguimiento de metas de ahorro (Estudio, Apartamento, Emergencias, Ahorro, Viaje) con vinculación opcional a CDT.
- **Notas:** notas agrupadas por colores con recordatorios.
- **Ajustes:** tema claro/oscuro, color principal, salario y gastos planeados (con soporte para gastos sin fecha fija), bitácora **Mi moto** (cambios por pieza, km, SOAT y tecnomecánica) y copia de seguridad en JSON.

## Desarrollo

```bash
npm install
npm run dev        # Servidor local de desarrollo
npm run build      # Compilación completa (Android APK)
npm run build:web  # Compilación de la página web pública (docs/, sin emprendimiento)
```
