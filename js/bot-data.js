// Datos del guía NPC. Solo información entregada por el cliente.
// keywords: en minúscula y sin tildes (la búsqueda normaliza el texto del usuario igual).

export const SALUDO = '¡Hola! Soy el coach de Fitness Studio. ¿Qué quieres saber?';
export const NO_ENCONTRADO = 'Esa no me la sé, pero el coach te responde por WhatsApp.';

export const TEMAS = [
  {
    id: 'clase',
    label: '¿Cómo es una clase?',
    tema: 'cómo es una clase',
    keywords: ['clase', 'como funciona', 'sesion', 'fases', 'calentamiento'],
    respuesta: 'Dura de 60 a 90 minutos: calentamiento y activación, entrenamiento principal de fuerza, resistencia y movimientos funcionales, y vuelta a la calma. El coach corrige tu técnica y adapta cargas a tu nivel.',
    relacionados: ['cupo', 'hibrido', 'cortesia'],
  },
  {
    id: 'cupo',
    label: '¿Cuántos por clase?',
    tema: 'el tamaño de los grupos',
    keywords: ['personas', 'grupo', 'cupo', 'cuantos'],
    respuesta: 'Máximo 14 personas por clase. Entrenamos juntos, pero cada uno avanza a su ritmo.',
    relacionados: ['clase', 'horarios'],
  },
  {
    id: 'hibrido',
    label: '¿Qué es el entrenamiento híbrido?',
    tema: 'el entrenamiento híbrido',
    keywords: ['hibrido', 'hyrox', 'running', 'fuerza', 'competencia', 'correr'],
    respuesta: 'Combina fuerza, resistencia cardiovascular, running y ejercicios funcionales. También preparamos para competencias y Hyrox.',
    relacionados: ['nivel', 'coach', 'clase'],
  },
  {
    id: 'nivel',
    label: '¿Necesito experiencia?',
    tema: 'si necesito experiencia',
    keywords: ['principiante', 'experiencia', 'nivel', 'edad', 'empezar', 'nunca'],
    respuesta: 'No. Es para todos los niveles, de principiante a avanzado, y para todas las edades, de adolescentes a personas mayores.',
    relacionados: ['hibrido', 'cortesia', 'seguimiento'],
  },
  {
    id: 'horarios',
    label: 'Horarios',
    tema: 'los horarios',
    keywords: ['horario', 'hora', 'dias', 'manana', 'tarde', 'cuando'],
    respuesta: 'Lunes a viernes. Mañana: 5, 6, 7 y 8 a. m. Tarde: 4, 5, 6 y 7 p. m.',
    relacionados: ['ubicacion', 'precios', 'cortesia'],
  },
  {
    id: 'precios',
    label: 'Precios',
    tema: 'los precios y planes',
    keywords: ['precio', 'valor', 'plan', 'mensualidad', 'cuesta', 'costo', 'tarifa'],
    respuesta: 'Basic 2 días a la semana $100.000 · Standard 3 días $120.000 · Pro 4 días $140.000 · Premium 5 días $170.000 · Sesión única $35.000.',
    relacionados: ['cortesia', 'horarios'],
  },
  {
    id: 'cortesia',
    label: 'Clase de cortesía',
    tema: 'la clase de cortesía',
    keywords: ['gratis', 'prueba', 'cortesia', 'agendar', 'primera'],
    respuesta: 'Tu primera clase es gratis y dura 60 minutos. Agéndala por WhatsApp con un día de anticipación. Si no asistes, no se puede reagendar.',
    relacionados: ['llevar', 'horarios', 'ubicacion'],
  },
  {
    id: 'llevar',
    label: '¿Qué llevo?',
    tema: 'qué llevar a la clase',
    keywords: ['llevar', 'ropa', 'toalla', 'agua', 'llevo'],
    respuesta: 'Ropa deportiva, hidratación, toalla y todas las ganas.',
    relacionados: ['cortesia', 'clase'],
  },
  {
    id: 'ubicacion',
    label: 'Ubicación',
    tema: 'la ubicación',
    keywords: ['donde', 'direccion', 'ubicacion', 'fontibon', 'belen', 'llegar'],
    respuesta: 'Cra. 110 # 18B-19, Fontibón (Belén), Bogotá.',
    relacionados: ['parqueadero', 'horarios'],
  },
  {
    id: 'parqueadero',
    label: 'Parqueadero',
    tema: 'el parqueadero',
    keywords: ['parqueadero', 'carro', 'moto', 'bici', 'parquear'],
    respuesta: 'No tenemos parqueadero propio; carros y motos se parquean al frente y las bicis pueden entrar al estudio.',
    relacionados: ['ubicacion'],
  },
  {
    id: 'seguimiento',
    label: 'Seguimiento',
    tema: 'el seguimiento del progreso',
    keywords: ['seguimiento', 'progreso', 'bioimpedancia', 'elevva', 'app', 'valoracion'],
    respuesta: 'Empiezas con una valoración con bioimpedancia, hacemos valoraciones periódicas y ves tus estadísticas en la app Elevva.',
    relacionados: ['nivel', 'coach'],
  },
  {
    id: 'coach',
    label: 'El coach',
    tema: 'el coach',
    keywords: ['coach', 'entrenador', 'profesor', 'jhon'],
    respuesta: 'Jhon Anderson Sánchez Firacative, profesional en Cultura Física y Deporte, con 17 años de experiencia y certificado en metodología para Hyrox.',
    relacionados: ['hibrido', 'seguimiento'],
  },
];
