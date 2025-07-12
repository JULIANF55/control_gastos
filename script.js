// Array para almacenar todos los gastos
let gastos = [];

// Contador para IDs únicos
let contadorId = 1;

// Elementos del DOM que usaremos frecuentemente
const formGasto = document.getElementById('form-gasto');
const listaGastos = document.getElementById('lista-gastos');
const totalGastos = document.getElementById('total-gastos');
const totalCount = document.getElementById('total-count');
const mensajeVacio = document.getElementById('mensaje-vacio');
const btnLimpiar = document.getElementById('btn-limpiar');
const filtroCategoria = document.getElementById('filtro-categoria');

// Inicializar la aplicación cuando se carga la página
document.addEventListener('DOMContentLoaded', function() {
    // Cargar gastos desde localStorage si existen
    cargarGastosDesdeStorage();
    
    // Establecer la fecha actual por defecto
    const fechaInput = document.getElementById('fecha');
    fechaInput.valueAsDate = new Date();
    
    // Actualizar la vista inicial
    actualizarVista();
    
    // Event listeners
    formGasto.addEventListener('submit', agregarGasto);
    btnLimpiar.addEventListener('click', limpiarTodosLosGastos);
    filtroCategoria.addEventListener('change', filtrarGastos);
});

/**
 * Función para agregar un nuevo gasto
 * @param {Event} e - Evento del formulario
 */
function agregarGasto(e) {
    e.preventDefault();
    
    // Obtener valores del formulario
    const descripcion = document.getElementById('descripcion').value.trim();
    const monto = parseFloat(document.getElementById('monto').value);
    const categoria = document.getElementById('categoria').value;
    const fecha = document.getElementById('fecha').value;
    
    // Validación básica
    if (!descripcion || !monto || monto <= 0 || !categoria || !fecha) {
        alert('Por favor, completa todos los campos correctamente.');
        return;
    }
    
    // Crear objeto gasto
    const nuevoGasto = {
        id: contadorId++,
        descripcion: descripcion,
        monto: monto,
        categoria: categoria,
        fecha: fecha,
        fechaCreacion: new Date().toISOString()
    };
    
    // Agregar al array de gastos
    gastos.push(nuevoGasto);
    
    // Guardar en localStorage
    guardarGastosEnStorage();
    
    // Limpiar formulario
    formGasto.reset();
    document.getElementById('fecha').valueAsDate = new Date();
    
    // Actualizar la vista
    actualizarVista();
    
    // Mostrar mensaje de éxito
    mostrarMensaje('Gasto agregado exitosamente', 'success');
}

/**
 * Función para eliminar un gasto específico
 * @param {number} id - ID del gasto a eliminar
 */
function eliminarGasto(id) {
    if (confirm('¿Estás seguro de que quieres eliminar este gasto?')) {
        // Filtrar el array para remover el gasto con el ID especificado
        gastos = gastos.filter(gasto => gasto.id !== id);
        
        // Guardar cambios en localStorage
        guardarGastosEnStorage();
        
        // Actualizar la vista
        actualizarVista();
        
        // Mostrar mensaje de confirmación
        mostrarMensaje('Gasto eliminado exitosamente', 'success');
    }
}

/**
 * Función para limpiar todos los gastos
 */
function limpiarTodosLosGastos() {
    if (gastos.length === 0) {
        alert('No hay gastos para eliminar.');
        return;
    }
    
    if (confirm('¿Estás seguro de que quieres eliminar TODOS los gastos? Esta acción no se puede deshacer.')) {
        gastos = [];
        guardarGastosEnStorage();
        actualizarVista();
        mostrarMensaje('Todos los gastos han sido eliminados', 'success');
    }
}

/**
 * Función para filtrar gastos por categoría
 */
function filtrarGastos() {
    const categoriaSeleccionada = filtroCategoria.value;
    mostrarGastos(categoriaSeleccionada);
}

/**
 * Función para mostrar los gastos en la lista
 * @param {string} filtroCategoria - Categoría para filtrar (opcional)
 */
function mostrarGastos(filtroCategoria = '') {
    // Filtrar gastos según la categoría seleccionada
    let gastosFiltrados = gastos;
    if (filtroCategoria) {
        gastosFiltrados = gastos.filter(gasto => gasto.categoria === filtroCategoria);
    }
    
    // Limpiar la lista actual
    listaGastos.innerHTML = '';
    
    // Si no hay gastos, mostrar mensaje
    if (gastosFiltrados.length === 0) {
        const mensaje = filtroCategoria ? 
            `No hay gastos en la categoría "${filtroCategoria}".` : 
            'No hay gastos registrados aún.';
        
        listaGastos.innerHTML = `
            <div class="mensaje-vacio">
                <p>${mensaje}</p>
                ${!filtroCategoria ? '<p>¡Agrega tu primer gasto usando el formulario de arriba!</p>' : ''}
            </div>
        `;
        return;
    }
    
    // Ordenar gastos por fecha (más recientes primero)
    gastosFiltrados.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    
    // Crear elementos HTML para cada gasto
    gastosFiltrados.forEach(gasto => {
        const gastoElement = crearElementoGasto(gasto);
        listaGastos.appendChild(gastoElement);
    });
}

/**
 * Función para crear el elemento HTML de un gasto
 * @param {Object} gasto - Objeto gasto
 * @returns {HTMLElement} - Elemento HTML del gasto
 */
function crearElementoGasto(gasto) {
    const gastoDiv = document.createElement('div');
    gastoDiv.className = 'gasto-item';
    
    // Formatear fecha para mostrar
    const fechaFormateada = new Date(gasto.fecha).toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    
    gastoDiv.innerHTML = `
        <div class="gasto-info">
            <div class="gasto-descripcion">${gasto.descripcion}</div>
            <div class="gasto-detalles">${fechaFormateada}</div>
        </div>
        <div class="gasto-categoria categoria-${gasto.categoria}">
            ${gasto.categoria}
        </div>
        <div class="gasto-monto">$${gasto.monto.toFixed(2)}</div>
        <button class="btn-eliminar" onclick="eliminarGasto(${gasto.id})">
            Eliminar
        </button>
    `;
    
    return gastoDiv;
}

/**
 * Función para calcular el total de gastos
 * @param {string} filtroCategoria - Categoría para filtrar el cálculo (opcional)
 * @returns {number} - Total de gastos
 */
function calcularTotal(filtroCategoria = '') {
    let gastosParaCalcular = gastos;
    
    if (filtroCategoria) {
        gastosParaCalcular = gastos.filter(gasto => gasto.categoria === filtroCategoria);
    }
    
    return gastosParaCalcular.reduce((total, gasto) => total + gasto.monto, 0);
}

/**
 * Función para actualizar el resumen (total y contador)
 */
function actualizarResumen() {
    const categoriaSeleccionada = filtroCategoria.value;
    const total = calcularTotal(categoriaSeleccionada);
    
    let gastosParaContar = gastos;
    if (categoriaSeleccionada) {
        gastosParaContar = gastos.filter(gasto => gasto.categoria === categoriaSeleccionada);
    }
    
    totalGastos.textContent = `$${total.toFixed(2)}`;
    totalCount.textContent = gastosParaContar.length;
}

/**
 * Función principal para actualizar toda la vista
 */
function actualizarVista() {
    mostrarGastos(filtroCategoria.value);
    actualizarResumen();
}

/**
 * Función para guardar gastos en localStorage
 */
function guardarGastosEnStorage() {
    try {
        localStorage.setItem('gastos-personales', JSON.stringify(gastos));
        localStorage.setItem('contador-id', contadorId.toString());
    } catch (error) {
        console.error('Error al guardar en localStorage:', error);
    }
}

/**
 * Función para cargar gastos desde localStorage
 */
function cargarGastosDesdeStorage() {
    try {
        const gastosGuardados = localStorage.getItem('gastos-personales');
        const contadorGuardado = localStorage.getItem('contador-id');
        
        if (gastosGuardados) {
            gastos = JSON.parse(gastosGuardados);
        }
        
        if (contadorGuardado) {
            contadorId = parseInt(contadorGuardado);
        }
    } catch (error) {
        console.error('Error al cargar desde localStorage:', error);
        gastos = [];
        contadorId = 1;
    }
}

/**
 * Función para mostrar mensajes temporales al usuario
 * @param {string} mensaje - Mensaje a mostrar
 * @param {string} tipo - Tipo de mensaje ('success', 'error', 'info')
 */
function mostrarMensaje(mensaje, tipo = 'info') {
    // Crear elemento de mensaje
    const mensajeDiv = document.createElement('div');
    mensajeDiv.className = `mensaje-temporal mensaje-${tipo}`;
    mensajeDiv.textContent = mensaje;
    
    // Estilos básicos para el mensaje
    mensajeDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${tipo === 'success' ? '#2ecc71' : tipo === 'error' ? '#e74c3c' : '#3498db'};
        color: white;
        padding: 15px 20px;
        border-radius: 5px;
        z-index: 1000;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        font-weight: bold;
    `;
    
    // Agregar al documento
    document.body.appendChild(mensajeDiv);
    
    // Remover después de 3 segundos
    setTimeout(() => {
        if (mensajeDiv.parentNode) {
            mensajeDiv.parentNode.removeChild(mensajeDiv);
        }
    }, 3000);
}

/**
 * Función para exportar gastos como CSV (funcionalidad adicional)
 */
function exportarCSV() {
    if (gastos.length === 0) {
        alert('No hay gastos para exportar.');
        return;
    }
    
    let csvContent = 'Descripción,Monto,Categoría,Fecha\n';
    
    gastos.forEach(gasto => {
        csvContent += `"${gasto.descripcion}",${gasto.monto},"${gasto.categoria}","${gasto.fecha}"\n`;
    });
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'gastos-personales.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}