# JFinanzas

Quiero crear "JFinanzas", una app Android de finanzas personales para mi celular (Xiaomi Redmi Note 15 Pro 5G). Antes de escribir código, muéstrame el plan y pregúntame lo que no esté claro.

## Referencias
- Revisa las imágenes de la carpeta `referencias`. Quiero una estructura, animaciones y facilidad de uso muy parecidas, pero con identidad propia: mi logo del lobo, mi nombre y mis colores. No copies su nombre, logo ni ilustraciones.
- Busca mi logo dentro del proyecto. Si no estás seguro de cuál es, pregúntame.

## Tecnología
- HTML, CSS y JavaScript, empaquetado con Capacitor.
- Datos en SQLite. Notificaciones locales con Capacitor.
- 100% sin internet: sin CDN, fuentes externas, cuentas ni servidores.
- Pesos colombianos sin decimales, formato `COP$1.250.000`. Todo en español.
- Iconos SVG o librería local (Lucide). Genera imágenes solo para el icono de la app, el lobo y los fondos de metas.
- Para bancos y suscripciones usa tarjetas o iconos con el color y el nombre. Si agrego logos en `referencias/logos`, úsalos.

## Configuración inicial (solo la primera vez)
Todos los pasos tienen flecha para regresar, botón "Continuar" y, después del salario, botón "Omitir".

**1. Salario**
- Emoji de dinero arriba, texto "Para empezar, ingresa tu salario".
- Anillo en el centro con `COP$0` en tono pálido, que se pone verde al escribir.
- Salario mensual y selector del día de pago.
- Al continuar, el anillo se llena de verde con efecto de salpicadura al completarse.

**2 a 6. Gastos**
- Arriba, fila de iconos: dinero y los 5 gastos. Los completados se pintan y muestran su valor; los pendientes quedan en gris.
- El anillo muestra el saldo restante, se actualiza mientras escribo y pinta un tramo del color de cada gasto según su porcentaje. El resto queda apagado.
- Cada tarjeta tiene nombre, "Monto mensual" y `COP$0` pálido que toma su color al escribir. Después muestra un calendario para elegir el día de pago.

| Paso | Categoría | Color | Detalle |
|---|---|---|---|
| 2 | Alquiler | Café | Monto y día |
| 3 | Suscripciones | Morado | Netflix, Gemini Pro, Claro y otras comunes. Cada una con monto y día |
| 4 | Transporte (moto) | Azul | Ingreso el promedio SEMANAL; mensual = semanal x 4,33. Sin fecha obligatoria |
| 5 | Alimentación | Naranja | Fecha opcional |
| 6 | Servicios | Turquesa | Gas y otros, con día de pago |

**7. Saldos iniciales:** Nequi, Bancolombia, efectivo, CDT en Bancolombia (aún no lo abro: monto, plazo, tasa y vencimiento opcionales) y tarjeta de crédito Banco de Bogotá (deuda actual, día de corte y día de pago).

**8. Análisis del presupuesto:** gastos, disponible para ahorrar y porcentajes.

**9. Meta:** "¿Cuánto quieres lograr ahorrar?", nombre de la meta, plazo, y valor con barra deslizante que empieza en COP$0 y cambia de color al moverla. También permite escribir el valor.

**10. Propuestas:** 4 planes calculados localmente (Relajado, Equilibrado, Intensivo y Con ventas de Julifor3D), con ahorro mensual y fecha estimada. Si no alcanza con lo disponible, avísame.

**11. Proyección:** "Así podría ser tu patrimonio", con porcentajes. Al continuar abre Movimientos.

## Menú inferior
Patrimonio · Metas · **Movimientos** (centro, pantalla de inicio) · Julifor3D · Calculadora

## Movimientos
- Arriba solo el selector de mes: anterior, actual (seleccionado) y siguiente. Sin tira de días.
- Tres opciones arriba: Calendario (izquierda), Movimientos (centro, seleccionada) y Presupuesto (derecha).
- **Calendario:** número pequeño y debajo los iconos de lo que corresponde a ese día. Al tocar un día puedo ver y agregar un gasto o ingreso en esa fecha.
- **Movimientos:** lista de ingresos y gastos registrados en el mes y pagos pendientes.
- **Presupuesto:** anillo con porcentajes y colores, planeado contra gastado y proyección del mes.
- Botones visibles "+ Gasto" y "+ Ingreso", con valor, categoría, cuenta y fecha (hoy por defecto).
- Resaltar en rojo los pagos de hoy y los vencidos sin marcar, también en el calendario. Botón "Marcar como pagado": registra el movimiento, descuenta de la cuenta y quita el rojo.
- Lo configurado es lo PLANEADO. Solo los movimientos registrados o marcados como pagados cambian saldos, sin duplicar.

## Patrimonio
- Total y una tarjeta por cuenta con su saldo.
- La deuda de la tarjeta de crédito resta.
- Transferencias entre cuentas (no cuentan como gasto ni ingreso). Pagar la tarjeta es una transferencia.

## Metas
Tarjetas grandes con imagen de fondo, valor, fecha, porcentaje, barra, ahorrado y restante. Puedo agregar varias.

## Julifor3D
Ventas, gastos (filamento e insumos) y ganancia del mes, separados de lo personal. Si paso dinero del negocio a lo personal, se registra como transferencia.

## Calculadora de impresión 3D
- Opciones: un color o multicolor.
- Por cada color: gramos y precio del kilo. En multicolor, gramos de purga o desperdicio.
- Tiempo de impresión (los datos los tomo de Creality Print).
- Campos editables: consumo de la impresora (W), precio del kWh, desgaste por hora, empaque, % de fallos y % de ganancia. Recordar los últimos valores.
- Material = suma de (gramos x precio del kilo / 1000), incluida la purga.
- Costo = (material + energía + desgaste + empaque) x (1 + % fallos).
- Precio sugerido = costo x (1 + % ganancia).
- Botón para registrar el resultado como venta en Julifor3D.

## Ajustes
- Modo claro (crema), modo oscuro y varias opciones de color principal. El texto debe leerse bien en todas.
- Editar y borrar salario, gastos, cuentas, metas y movimientos.
- Exportar e importar copia de seguridad.
- Recordatorios de SOAT, tecnomecánica y mantenimiento de la moto.
- Sin PIN ni huella.

## Notificaciones
Aviso el día antes de cada pago y el mismo día. Pide el permiso y explícame cómo evitar que el celular las bloquee por ahorro de batería. Los pagos con día 29 a 31 caen el último día en los meses más cortos.

## Cómo trabajar
Construye por etapas. Al final de cada una genera un APK de prueba, dime dónde quedó y espera mi aprobación. Las actualizaciones deben instalarse sin borrar mis datos.
1. Diseño, navegación y temas.
2. Configuración inicial y base de datos.
3. Movimientos, calendario y alertas.
4. Patrimonio y metas.
5. Julifor3D y calculadora.
6. Notificaciones y copia de seguridad.
