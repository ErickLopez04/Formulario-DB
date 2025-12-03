// CONFIGURACIÓN DE SUPABASE - REEMPLAZA CON TUS DATOS
const SUPABASE_URL = 'https://fcemwqwjwxxacfqkyfip.supabase.co';  // Tu URL de Supabase
const SUPABASE_ANON_KEY = 'sb_publishable_LE8wzfy5SMgZ6-3K4WCCJw__K5ZrZ86';  // Tu clave anónima de Supabase

// Inicializar Supabase
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

console.log('Supabase configurado correctamente');

// Para verificar la conexión, descomenta estas líneas:
// supabase.from('employees').select('count').then(response => {
//     console.log('Conexión exitosa:', response);
// }).catch(error => {
//     console.error('Error de conexión:', error);
// });