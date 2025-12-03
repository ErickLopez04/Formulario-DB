document.addEventListener('DOMContentLoaded', function() {
    // Elementos del DOM
    const connectionStatus = document.getElementById('connectionStatus');
    const employeeForm = document.getElementById('employeeForm');
    const saveBtn = document.getElementById('saveBtn');
    const updateBtn = document.getElementById('updateBtn');
    const cancelBtn = document.getElementById('cancelBtn');
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const exportBtn = document.getElementById('exportBtn');
    const tableBody = document.getElementById('tableBody');
    const totalCount = document.getElementById('totalCount');
    const activeCount = document.getElementById('activeCount');
    
    let editingId = null;
    
    // Verificar conexión con Supabase
    async function checkConnection() {
        try {
            // Intentar una consulta simple
            const { data, error } = await supabase
                .from('employees')
                .select('count')
                .limit(1);
            
            if (error) throw error;
            
            connectionStatus.textContent = 'Conectado a Supabase';
            connectionStatus.className = 'status online';
            return true;
        } catch (error) {
            console.error('Error de conexión:', error);
            connectionStatus.textContent = 'Error de conexión';
            connectionStatus.className = 'status offline';
            return false;
        }
    }
    
    // Cargar empleados desde Supabase
    async function loadEmployees(searchQuery = '') {
        try {
            tableBody.innerHTML = '<tr><td colspan="5" class="loading">Cargando empleados...</td></tr>';
            
            let query = supabase
                .from('employees')
                .select('*')
                .order('created_at', { ascending: false });
            
            // Aplicar búsqueda si hay término
            if (searchQuery && searchQuery.trim() !== '') {
                const searchTerm = searchQuery.trim();
                query = query.or(`name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,department.ilike.%${searchTerm}%`);
            }
            
            const { data: employees, error } = await query;
            
            if (error) throw error;
            
            renderEmployees(employees || []);
            updateStats(employees || []);
        } catch (error) {
            console.error('Error al cargar empleados:', error);
            tableBody.innerHTML = `<tr><td colspan="5" class="no-data">Error al cargar datos: ${error.message}</td></tr>`;
        }
    }
    
    // Renderizar empleados en la tabla
    function renderEmployees(employees) {
        tableBody.innerHTML = '';
        
        if (employees.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="no-data">
                        ${searchInput.value.trim() ? 'No se encontraron resultados' : 'No hay empleados registrados'}
                    </td>
                </tr>
            `;
            return;
        }
        
        employees.forEach(employee => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${employee.id}</td>
                <td>${employee.name}</td>
                <td>${employee.email}</td>
                <td>${employee.department}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-edit" data-id="${employee.id}">Editar</button>
                        <button class="btn-delete" data-id="${employee.id}">Eliminar</button>
                    </div>
                </td>
            `;
            tableBody.appendChild(row);
        });
        
        // Agregar event listeners a los botones de acción
        document.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', () => editEmployee(parseInt(btn.dataset.id)));
        });
        
        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', () => deleteEmployee(parseInt(btn.dataset.id)));
        });
    }
    
    // Actualizar estadísticas
    function updateStats(employees) {
        totalCount.textContent = employees.length;
        const active = employees.filter(emp => emp.active).length;
        activeCount.textContent = active;
    }
    
    // Guardar nuevo empleado
    employeeForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Validar campos
        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const department = document.getElementById('department').value;
        
        if (!name || !email || !department) {
            alert('Por favor, complete los campos obligatorios: Nombre, Email y Departamento');
            return;
        }
        
        const employee = {
            name: name,
            email: email,
            department: department,
            salary: document.getElementById('salary').value ? parseFloat(document.getElementById('salary').value) : null,
            hire_date: document.getElementById('hireDate').value || null,
            active: document.getElementById('active').checked,
            updated_at: new Date().toISOString()
        };
        
        try {
            if (editingId) {
                // Actualizar empleado existente
                const { error } = await supabase
                    .from('employees')
                    .update(employee)
                    .eq('id', editingId);
                
                if (error) throw error;
                alert('✅ Empleado actualizado exitosamente');
            } else {
                // Crear nuevo empleado
                const { error } = await supabase
                    .from('employees')
                    .insert([employee]);
                
                if (error) throw error;
                alert('✅ Empleado agregado exitosamente');
            }
            
            resetForm();
            await loadEmployees();
        } catch (error) {
            console.error('Error:', error);
            if (error.code === '23505') {
                alert('❌ Error: Ya existe un empleado con este email');
            } else {
                alert('❌ Error: ' + error.message);
            }
        }
    });
    
    // Editar empleado
    async function editEmployee(id) {
        try {
            const { data: employee, error } = await supabase
                .from('employees')
                .select('*')
                .eq('id', id)
                .single();
            
            if (error) throw error;
            
            // Llenar el formulario
            document.getElementById('employeeId').value = id;
            document.getElementById('name').value = employee.name;
            document.getElementById('email').value = employee.email;
            document.getElementById('department').value = employee.department;
            document.getElementById('salary').value = employee.salary || '';
            document.getElementById('hireDate').value = employee.hire_date || '';
            document.getElementById('active').checked = employee.active;
            
            // Cambiar a modo edición
            editingId = id;
            saveBtn.disabled = true;
            updateBtn.disabled = false;
            cancelBtn.disabled = false;
            
            // Cambiar texto del botón
            updateBtn.textContent = 'Actualizar (' + id + ')';
        } catch (error) {
            alert('❌ Error al cargar empleado: ' + error.message);
        }
    }
    
    // Actualizar empleado (botón)
    updateBtn.addEventListener('click', async function() {
        if (!editingId) return;
        
        // Validar campos
        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const department = document.getElementById('department').value;
        
        if (!name || !email || !department) {
            alert('Por favor, complete los campos obligatorios: Nombre, Email y Departamento');
            return;
        }
        
        const employee = {
            name: name,
            email: email,
            department: department,
            salary: document.getElementById('salary').value ? parseFloat(document.getElementById('salary').value) : null,
            hire_date: document.getElementById('hireDate').value || null,
            active: document.getElementById('active').checked,
            updated_at: new Date().toISOString()
        };
        
        try {
            const { error } = await supabase
                .from('employees')
                .update(employee)
                .eq('id', editingId);
            
            if (error) throw error;
            alert('✅ Empleado actualizado exitosamente');
            resetForm();
            await loadEmployees();
        } catch (error) {
            console.error('Error:', error);
            if (error.code === '23505') {
                alert('❌ Error: Ya existe un empleado con este email');
            } else {
                alert('❌ Error: ' + error.message);
            }
        }
    });
    
    // Cancelar edición
    cancelBtn.addEventListener('click', resetForm);
    
    // Eliminar empleado
    async function deleteEmployee(id) {
        if (!confirm('¿Está seguro de eliminar este empleado?')) {
            return;
        }
        
        try {
            const { error } = await supabase
                .from('employees')
                .delete()
                .eq('id', id);
            
            if (error) throw error;
            alert('✅ Empleado eliminado exitosamente');
            await loadEmployees();
        } catch (error) {
            alert('❌ Error: ' + error.message);
        }
    }
    
    // Buscar empleados
    searchBtn.addEventListener('click', async function() {
        await loadEmployees(searchInput.value);
    });
    
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            loadEmployees(searchInput.value);
        }
    });
    
    // Limpiar búsqueda
    clearSearchBtn.addEventListener('click', async function() {
        searchInput.value = '';
        await loadEmployees();
    });
    
    // Exportar datos a JSON
    exportBtn.addEventListener('click', async function() {
        try {
            const { data: employees, error } = await supabase
                .from('employees')
                .select('*')
                .order('id');
            
            if (error) throw error;
            
            const dataStr = JSON.stringify(employees, null, 2);
            const blob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'empleados.json';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            alert('✅ Datos exportados exitosamente');
        } catch (error) {
            alert('❌ Error al exportar datos: ' + error.message);
        }
    });
    
    // Reiniciar formulario
    function resetForm() {
        employeeForm.reset();
        document.getElementById('employeeId').value = '';
        document.getElementById('active').checked = true;
        document.getElementById('hireDate').value = '';
        
        editingId = null;
        saveBtn.disabled = false;
        updateBtn.disabled = true;
        cancelBtn.disabled = true;
        updateBtn.textContent = 'Actualizar';
    }
    
    // Inicializar la aplicación
    async function init() {
        console.log('Inicializando aplicación...');
        const connected = await checkConnection();
        if (connected) {
            await loadEmployees();
        } else {
            tableBody.innerHTML = '<tr><td colspan="5" class="no-data">Error de conexión con Supabase</td></tr>';
        }
    }
    
    init();
});