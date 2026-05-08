import React, { useState, useEffect } from 'react';
import { 
  Calendar, Clock, User, Users, LogOut, Trash2, Plus, CheckCircle, 
  XCircle, CreditCard, UserPlus, ShieldAlert, CalendarDays, AlertTriangle, 
  Repeat, LayoutGrid, ListTodo, ChevronLeft, ChevronRight, History, 
  Award, Search, Archive, ArchiveRestore, BarChart3, FileText, MapPin, 
  MessageCircle, Instagram, Lock
} from 'lucide-react';

// --- UTILIDADES DE SEGURIDAD (Simuladas para FrontEnd) ---
// 1. Simulación de Hashing (NUNCA usar en producción, usar bcrypt en Backend)
const simulateHash = (password) => {
  return btoa(password + "_sal_secreta_simulada").slice(0, 20); // Simulación rudimentaria
};

// 2. Sanitización básica para prevenir XSS simple
const sanitizeInput = (str) => {
  if (typeof str !== 'string') return str;
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
};

export default function App() {
  // --- ESTADOS PRINCIPALES ---
  // Usuarios del sistema (Contraseñas ahora están "hasheadas")
  const [users, setUsers] = useState([
    { id: 1, username: 'admin', passwordHash: simulateHash('@kinesio10'), role: 'admin', credits: 0, fixedSchedules: [], cancellations: 0, isArchived: false, privateNotes: '' },
    { id: 2, username: 'laura', passwordHash: simulateHash('123'), role: 'client', credits: 8, creditExpirationDate: '2026-06-08', fixedSchedules: [], cancellations: 0, isArchived: false, phone: '1123456789', age: 32, privateNotes: 'Cuidado con la zona lumbar, ejercicios modificados.' },
    { id: 3, username: 'sofia', passwordHash: simulateHash('123'), role: 'client', credits: 4, creditExpirationDate: '2026-06-08', fixedSchedules: [], cancellations: 2, isArchived: false, phone: '', age: 28, privateNotes: '' },
  ]);

  // Clases (con registro de asistencia)
  const [classes, setClasses] = useState([
    { id: 1, date: '2026-05-08', time: '09:00', maxCapacity: 4, attendees: ['laura'], attendance: { 'laura': 'present' } },
  ]);

  // Reglas de Turnos Fijos
  const [recurringSchedules, setRecurringSchedules] = useState([]);

  const [currentUser, setCurrentUser] = useState(null);
  const [loginError, setLoginError] = useState('');

  const dayNameToNumber = { 'Domingo': 0, 'Lunes': 1, 'Martes': 2, 'Miércoles': 3, 'Jueves': 4, 'Viernes': 5, 'Sábado': 6 };

  // --- EFECTOS AUTOMÁTICOS ---
  // 1. Expiración de Créditos
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setUsers(prev => prev.map(u => {
      if (u.role === 'client' && u.creditExpirationDate && u.creditExpirationDate < today && u.credits > 0) {
        return { ...u, credits: 0 }; // Vencieron los créditos
      }
      return u;
    }));
  }, []);

  // 2. Ventana Móvil (3 semanas para turnos fijos)
  useEffect(() => {
    if (recurringSchedules.length === 0) return;

    setClasses(prevClasses => {
      let newClasses = [...prevClasses];
      let updated = false;
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      recurringSchedules.forEach(schedule => {
        const targetDay = dayNameToNumber[schedule.day];
        let d = new Date(today);
        while (d.getDay() !== targetDay) d.setDate(d.getDate() + 1);

        for (let i = 0; i < 3; i++) {
          const dateStr = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
          const exists = newClasses.some(c => c.date === dateStr && c.time === schedule.time);

          if (!exists) {
            newClasses.push({
              id: Date.now() + Math.random() + i,
              date: dateStr,
              time: schedule.time,
              maxCapacity: schedule.capacity,
              attendees: [],
              attendance: {},
              recurringId: schedule.id
            });
            updated = true;
          }
          d.setDate(d.getDate() + 7);
        }
      });

      if (updated) {
        return newClasses.sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));
      }
      return prevClasses;
    });
  }, [recurringSchedules]);

  // --- FUNCIONES DE AUTENTICACIÓN ---
  const handleLogin = (username, password) => {
    const sanitizedUsername = sanitizeInput(username.toLowerCase());
    const inputHash = simulateHash(password); // Hashear el intento para comparar
    
    // Evitar ataques de enumeración de usuarios demorando artificialmente (simulación básica)
    setTimeout(() => {
        const user = users.find(u => u.username === sanitizedUsername && u.passwordHash === inputHash);
        if (user) {
          if (user.isArchived) {
            setLoginError('Esta cuenta ha sido archivada. Contacta a la administradora.');
          } else {
            // SEGURIDAD: Solo guardar información necesaria en la sesión, NUNCA el hash completo o notas ajenas en este contexto.
            setCurrentUser({ id: user.id, username: user.username, role: user.role });
            setLoginError('');
          }
        } else {
          // Mensaje genérico para no confirmar si existe el usuario o falló la clave
          setLoginError('Credenciales incorrectas o cuenta inactiva.');
        }
    }, 300); // Retardo artificial de 300ms
  };

  const handleLogout = () => setCurrentUser(null);

  // --- MIDDLEWARE DE AUTORIZACIÓN SIMULADO ---
  const requireAdmin = (action) => {
    if (!currentUser || currentUser.role !== 'admin') {
      console.warn("Intento de acceso no autorizado a función de administrador.");
      return false; // Bloquear acción
    }
    return true; // Permitir acción
  };

  // --- FUNCIONES DEL ADMINISTRADOR (Protegidas) ---
  const handleCreateUser = (username, password, initialCredits, phone, age) => {
    if (!requireAdmin()) return;
    
    const expireDate = new Date();
    expireDate.setDate(expireDate.getDate() + 30);
    
    setUsers([...users, {
      id: Date.now(),
      username: sanitizeInput(username.toLowerCase()), // Saneamiento
      passwordHash: simulateHash(password), // Guardar "Hash", nunca texto plano
      role: 'client',
      credits: parseInt(initialCredits) || 0,
      creditExpirationDate: expireDate.toISOString().split('T')[0],
      fixedSchedules: [],
      cancellations: 0,
      isArchived: false,
      phone: sanitizeInput(phone) || '',
      age: age ? parseInt(age) : null,
      privateNotes: ''
    }]);
  };

  const handleUpdateCredits = (username, amount) => {
    if (!requireAdmin()) return;
    setUsers(users.map(u => u.username === username ? { ...u, credits: Math.max(0, u.credits + amount) } : u));
  };

  const handleRenewMonth = (username, amount) => {
    if (!requireAdmin()) return;
    const expireDate = new Date();
    expireDate.setDate(expireDate.getDate() + 30);
    setUsers(users.map(u => u.username === username ? { 
      ...u, 
      credits: u.credits + amount, 
      creditExpirationDate: expireDate.toISOString().split('T')[0] 
    } : u));
  };

  const handleToggleArchiveUser = (username) => {
    if (!requireAdmin()) return;
    // Evitar que el admin se archive a sí mismo accidentalmente o maliciosamente
    if (username === currentUser.username) return; 
    setUsers(users.map(u => u.username === username ? { ...u, isArchived: !u.isArchived } : u));
  };

  const handleDeleteUser = (username) => {
    if (!requireAdmin()) return;
    if (username === currentUser.username) return; // Protección adicional
    setUsers(users.filter(u => u.username !== username));
    setClasses(classes.map(c => ({
      ...c,
      attendees: c.attendees.filter(a => a !== username)
    })));
  };

  const handleUpdateNotes = (username, notes) => {
    if (!requireAdmin()) return;
    setUsers(users.map(u => u.username === username ? { ...u, privateNotes: sanitizeInput(notes) } : u));
  };

  const handleAddClass = (date, time, maxCapacity) => {
    if (!requireAdmin()) return;
    setClasses([...classes, {
      id: Date.now(), date, time, maxCapacity: parseInt(maxCapacity), attendees: [], attendance: {}
    }].sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`)));
  };

  const handleDeleteClass = (id) => {
      if (!requireAdmin()) return;
      setClasses(classes.filter(c => c.id !== id));
  }

  const handleAdminEnrollUser = (classId, username) => {
    if (!requireAdmin()) return;
    setClasses(classes.map(c => {
      if (c.id === classId && !c.attendees.includes(username) && c.attendees.length < c.maxCapacity) {
        return { ...c, attendees: [...c.attendees, username] };
      }
      return c;
    }));
    setUsers(users.map(u => u.username === username ? { ...u, credits: u.credits - 1 } : u));
  };

  const handleMarkAttendance = (classId, username, status) => {
    if (!requireAdmin()) return;
    setClasses(classes.map(c => {
      if (c.id === classId) {
        return { ...c, attendance: { ...(c.attendance || {}), [username]: status } };
      }
      return c;
    }));
  };

  // Turnos Fijos (Reglas Generales y Usuarios) - Protegidas
  const handleAddRecurringSchedule = (day, time, capacity) => {
    if (!requireAdmin()) return;
    setRecurringSchedules([...recurringSchedules, { id: Date.now(), day, time, capacity: parseInt(capacity) }]);
  };

  const handleRemoveRecurringSchedule = (id) => {
    if (!requireAdmin()) return;
    setRecurringSchedules(recurringSchedules.filter(r => r.id !== id));
    const todayStr = new Date().toISOString().split('T')[0];
    setClasses(prev => prev.filter(c => !(c.recurringId === id && c.date >= todayStr && c.attendees.length === 0)));
  };

  const handleAddFixedSchedule = (username, dayName, time) => {
    if (!requireAdmin()) return;
    // ... rest of handleAddFixedSchedule (unchanged logic)
    const targetDay = dayNameToNumber[dayName];
    const dates = [];
    let d = new Date();
    d.setHours(0, 0, 0, 0);
    while (d.getDay() !== targetDay) d.setDate(d.getDate() + 1);
    for (let i = 0; i < 4; i++) {
      dates.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'));
      d.setDate(d.getDate() + 7);
    }

    let currentClasses = [...classes];
    let enrolledCount = 0;
    dates.forEach(dateStr => {
      let existingClass = currentClasses.find(c => c.date === dateStr && c.time === time);
      if (!existingClass) {
        existingClass = { id: Date.now() + Math.random(), date: dateStr, time: time, maxCapacity: 4, attendees: [], attendance: {} };
        currentClasses.push(existingClass);
      }
      if (!existingClass.attendees.includes(username)) {
        existingClass.attendees.push(username);
        enrolledCount++;
      }
    });

    setClasses(currentClasses.sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`)));
    setUsers(users.map(u => u.username === username ? { 
      ...u, 
      fixedSchedules: u.fixedSchedules?.some(s => s.day === dayName && s.time === time) ? u.fixedSchedules : [...(u.fixedSchedules || []), { day: dayName, time }], 
      credits: u.credits - enrolledCount 
    } : u));
  };

  const handleRemoveFixedSchedule = (username, dayName, time) => {
    if (!requireAdmin()) return;
    let refundedCredits = 0;
    setClasses(classes.map(c => {
      const cDate = new Date(c.date + 'T00:00:00');
      if (c.date >= todayStr && cDate.getDay() === dayNameToNumber[dayName] && c.time === time && c.attendees.includes(username)) {
        refundedCredits++;
        return { ...c, attendees: c.attendees.filter(a => a !== username) };
      }
      return c;
    }));
    setUsers(users.map(u => u.username === username ? { 
      ...u, 
      fixedSchedules: (u.fixedSchedules || []).filter(s => !(s.day === dayName && s.time === time)),
      credits: u.credits + refundedCredits
    } : u));
  };

  // --- FUNCIONES DEL CLIENTE ---
  const bookClass = (classId) => {
    // Validar que el usuario que intenta reservar es el logueado actual
    const actualUser = users.find(u => u.username === currentUser.username);
    if (!actualUser || actualUser.credits <= 0) return; // Validación de seguridad: tiene créditos
    
    setClasses(classes.map(c => {
      if (c.id === classId && c.attendees.length < c.maxCapacity && !c.attendees.includes(actualUser.username)) {
        return { ...c, attendees: [...c.attendees, actualUser.username] };
      }
      return c;
    }));
    setUsers(users.map(u => u.username === actualUser.username ? { ...u, credits: u.credits - 1 } : u));
  };

  const cancelBooking = (classId, refundCredit = true) => {
    // Validar que solo cancela por sí mismo
    const actualUser = users.find(u => u.username === currentUser.username);
    if (!actualUser) return;

    setClasses(classes.map(c => c.id === classId ? { ...c, attendees: c.attendees.filter(user => user !== actualUser.username) } : c));
    setUsers(users.map(u => {
      if (u.username === actualUser.username) {
        return { ...u, credits: refundCredit ? u.credits + 1 : u.credits, cancellations: (u.cancellations || 0) + 1 };
      }
      return u;
    }));
  };

  // --- RENDERIZADO PRINCIPAL ---
  if (!currentUser) return <LoginForm onLogin={handleLogin} error={loginError} />;
  
  // Obtenemos los datos actualizados del usuario logueado
  const liveCurrentUser = users.find(u => u.username === currentUser.username);
  if (!liveCurrentUser) { handleLogout(); return null; } // Failsafe por si el usuario es borrado mientras está logueado

  // SEGURIDAD: Filtrado de datos para clientes.
  // Un cliente NUNCA debe recibir en sus props la lista completa de usuarios con notas privadas de otros.
  // En un entorno real esto lo hace el backend. Aquí simulamos enviando solo lo necesario.
  const safeUsersDataForClient = users.map(u => ({
      username: u.username,
      // Solo exponemos créditos si lo necesitáramos para mostrar rankings, etc. Mejor ocultarlo.
  }));

  return (
    <div className="min-h-screen bg-stone-100 text-stone-800 font-sans">
      <nav className="bg-lime-600 text-white shadow-md p-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-white p-1.5 rounded-full shadow-sm flex items-center justify-center">
            <img 
              src="Kinesio salud logo.webp" 
              alt="Logo Kinesio Salud" 
              className="w-8 h-8 object-contain rounded-full"
              onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/100x100/a4d233/white?text=KS'; }}
            />
          </div>
          <h1 className="text-xl font-bold tracking-wide">Kinesio Salud Pilates</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium capitalize">Hola, {liveCurrentUser.username}</p>
            {liveCurrentUser.role === 'client' && (
              <p className="text-xs bg-lime-700 px-2 py-0.5 rounded-full inline-block mt-1">
                {liveCurrentUser.credits} Créditos
              </p>
            )}
            {liveCurrentUser.role === 'admin' && <p className="text-xs text-lime-200">Administradora</p>}
          </div>
          <button onClick={handleLogout} className="flex items-center gap-1 bg-lime-700 hover:bg-lime-800 px-3 py-2 rounded transition-colors text-sm">
            <LogOut size={16} />
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto p-4 md:p-6 mt-4">
        {liveCurrentUser.role === 'admin' ? (
          <AdminDashboard 
            classes={classes} 
            // El admin sí recibe la lista completa
            users={users.filter(u => u.role === 'client')} 
            recurringSchedules={recurringSchedules}
            onAddClass={handleAddClass} 
            onDeleteClass={handleDeleteClass}
            onAddRecurring={handleAddRecurringSchedule}
            onRemoveRecurring={handleRemoveRecurringSchedule}
            onCreateUser={handleCreateUser}
            onUpdateCredits={handleUpdateCredits}
            onRenewMonth={handleRenewMonth}
            onEnrollUser={handleAdminEnrollUser}
            onAddFixedSchedule={handleAddFixedSchedule}
            onRemoveFixedSchedule={handleRemoveFixedSchedule}
            onMarkAttendance={handleMarkAttendance}
            onToggleArchiveUser={handleToggleArchiveUser}
            onDeleteUser={handleDeleteUser}
            onUpdateNotes={handleUpdateNotes}
          />
        ) : (
          <ClientDashboard 
            classes={classes} 
            user={liveCurrentUser} // Pasa SU perfil
            safeUsers={safeUsersDataForClient} // Pasa un listado seguro (sin datos privados) si lo necesitara
            onBook={bookClass} 
            onCancel={cancelBooking} 
          />
        )}
      </main>
    </div>
  );
}

// --- COMPONENTES SECUNDARIOS ---

function LoginForm({ onLogin, error }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const onSubmit = (e) => { e.preventDefault(); onLogin(username.trim(), password.trim()); };

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col justify-center items-center p-4">
      <div className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md border border-stone-200">
        <div className="flex justify-center mb-6">
          <div className="bg-lime-50 p-4 rounded-full shadow-inner border border-lime-100 flex items-center justify-center">
            <img 
              src="Kinesio salud logo.webp" 
              alt="Logo Kinesio Salud" 
              className="w-16 h-16 object-contain rounded-full"
              onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/100x100/a4d233/white?text=KS'; }}
            />
          </div>
        </div>
        <h2 className="text-2xl font-black text-center text-stone-800 mb-2">Kinesio Salud Pilates</h2>
        <p className="text-center text-stone-500 mb-6 text-sm">Ingresa a tu cuenta para gestionar turnos</p>
        
        {error && <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg flex items-center gap-2 border border-red-200"><ShieldAlert size={16} /> {error}</div>}

        <form onSubmit={onSubmit} className="space-y-5" autoComplete="off">
          <div>
            <label className="block text-sm font-bold text-stone-700 mb-1" htmlFor="username">Usuario</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={20} />
              <input id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full pl-10 pr-4 py-3 rounded-xl border border-stone-300 focus:ring-2 focus:ring-lime-500 outline-none" required />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-stone-700 mb-1" htmlFor="password">Contraseña</label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-stone-300 focus:ring-2 focus:ring-lime-500 outline-none" required />
          </div>
          <button type="submit" className="w-full bg-lime-500 hover:bg-lime-600 text-white font-bold py-3 rounded-xl shadow-md transition-colors text-lg">Ingresar</button>
        </form>
      </div>
    </div>
  );
}

// ... COMPONENTES DEL ADMIN ...
function AdminDashboard({ classes, users, recurringSchedules, onAddClass, onDeleteClass, onAddRecurring, onRemoveRecurring, onCreateUser, onUpdateCredits, onRenewMonth, onEnrollUser, onAddFixedSchedule, onRemoveFixedSchedule, onMarkAttendance, onToggleArchiveUser, onDeleteUser, onUpdateNotes }) {
  const [activeTab, setActiveTab] = useState('clases');

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-6 bg-white p-1.5 rounded-xl shadow-sm border border-stone-200 w-fit">
        <button onClick={() => setActiveTab('clases')} className={`px-4 py-2 rounded-lg font-bold text-sm transition-all ${activeTab === 'clases' ? 'bg-lime-500 text-white shadow-md' : 'text-stone-600 hover:bg-stone-100'}`}>
          Agenda y Clases
        </button>
        <button onClick={() => setActiveTab('alumnos')} className={`px-4 py-2 rounded-lg font-bold text-sm transition-all ${activeTab === 'alumnos' ? 'bg-lime-500 text-white shadow-md' : 'text-stone-600 hover:bg-stone-100'}`}>
          Alumnos y Pagos
        </button>
        <button onClick={() => setActiveTab('estadisticas')} className={`px-4 py-2 rounded-lg font-bold text-sm transition-all flex items-center gap-1 ${activeTab === 'estadisticas' ? 'bg-lime-500 text-white shadow-md' : 'text-stone-600 hover:bg-stone-100'}`}>
          <BarChart3 size={16} /> Rendimiento
        </button>
      </div>

      {activeTab === 'clases' && (
        <AdminClases classes={classes} users={users} recurringSchedules={recurringSchedules} onAdd={onAddClass} onDelete={onDeleteClass} onEnroll={onEnrollUser} onAddRecurring={onAddRecurring} onRemoveRecurring={onRemoveRecurring} onMarkAttendance={onMarkAttendance} />
      )}
      {activeTab === 'alumnos' && (
        <AdminAlumnos classes={classes} users={users} onCreateUser={onCreateUser} onUpdateCredits={onUpdateCredits} onRenewMonth={onRenewMonth} onAddFixed={onAddFixedSchedule} onRemoveFixed={onRemoveFixedSchedule} onToggleArchiveUser={onToggleArchiveUser} onDeleteUser={onDeleteUser} onUpdateNotes={onUpdateNotes}/>
      )}
      {activeTab === 'estadisticas' && (
        <AdminEstadisticas classes={classes} />
      )}
    </div>
  );
}

function AdminClases({ classes, users, recurringSchedules, onAdd, onDelete, onEnroll, onAddRecurring, onRemoveRecurring, onMarkAttendance }) {
  const [mode, setMode] = useState('single');
  const [viewMode, setViewMode] = useState('cards');
  const [date, setDate] = useState('');
  const [day, setDay] = useState('Lunes');
  const [time, setTime] = useState('');
  const [capacity, setCapacity] = useState(4);

  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const d = new Date();
    const dw = d.getDay() || 7;
    d.setHours(-24 * (dw - 1));
    return d;
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'single' && date && time) { onAdd(date, time, capacity); setDate(''); setTime(''); setCapacity(4); } 
    else if (mode === 'recurring' && day && time) { onAddRecurring(day, time, capacity); setTime(''); setCapacity(4); }
  };

  const shiftWeek = (days) => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(newDate.getDate() + days);
    setCurrentWeekStart(newDate);
  };

  const getDaysOfWeek = () => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(currentWeekStart);
      d.setDate(d.getDate() + i);
      days.push(d);
    }
    return days;
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-8">
      <section className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <h2 className="text-xl font-bold text-stone-800 flex items-center gap-2">
            <Calendar size={24} className="text-lime-600" /> Habilitar Nuevos Turnos
          </h2>
          <div className="flex bg-stone-100 p-1 rounded-lg">
            <button onClick={() => setMode('single')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${mode === 'single' ? 'bg-white shadow-sm text-stone-800' : 'text-stone-500'}`}>Clase Única</button>
            <button onClick={() => setMode('recurring')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${mode === 'recurring' ? 'bg-white shadow-sm text-stone-800' : 'text-stone-500'}`}>Turno Fijo (3 Semanas)</button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-4 items-end">
          {mode === 'single' ? (
            <div className="w-full md:w-1/4">
              <label className="block text-sm font-bold text-stone-600 mb-1">Fecha</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full p-2 rounded-lg border border-stone-300 outline-none focus:border-lime-500 focus:ring-1 focus:ring-lime-500" required />
            </div>
          ) : (
            <div className="w-full md:w-1/4">
              <label className="block text-sm font-bold text-stone-600 mb-1">Día de la Semana</label>
              <select value={day} onChange={(e) => setDay(e.target.value)} className="w-full p-2 rounded-lg border border-stone-300 outline-none focus:border-lime-500 focus:ring-1 focus:ring-lime-500">
                <option value="Lunes">Todos los Lunes</option>
                <option value="Martes">Todos los Martes</option>
                <option value="Miércoles">Todos los Miércoles</option>
                <option value="Jueves">Todos los Jueves</option>
                <option value="Viernes">Todos los Viernes</option>
                <option value="Sábado">Todos los Sábados</option>
                <option value="Domingo">Todos los Domingos</option>
              </select>
            </div>
          )}
          <div className="w-full md:w-1/4">
            <label className="block text-sm font-bold text-stone-600 mb-1">Hora</label>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-full p-2 rounded-lg border border-stone-300 outline-none focus:border-lime-500 focus:ring-1 focus:ring-lime-500" required />
          </div>
          <div className="w-full md:w-1/4">
            <label className="block text-sm font-bold text-stone-600 mb-1">Cupo Máximo</label>
            <input type="number" min="1" max="10" value={capacity} onChange={(e) => setCapacity(e.target.value)} className="w-full p-2 rounded-lg border border-stone-300 outline-none focus:border-lime-500 focus:ring-1 focus:ring-lime-500" required />
          </div>
          <div className="w-full md:w-1/4">
             <button type="submit" className="w-full bg-lime-500 hover:bg-lime-600 text-white font-bold py-2 px-4 rounded-lg transition-colors flex justify-center items-center gap-1 shadow-sm">
               {mode === 'single' ? <Plus size={18} /> : <Repeat size={18} />} {mode === 'single' ? 'Crear Turno' : 'Crear Regla'}
             </button>
          </div>
        </form>

        {recurringSchedules.length > 0 && (
          <div className="mt-6 p-4 bg-lime-50 rounded-xl border border-lime-200">
            <h3 className="font-bold text-lime-800 mb-3 flex items-center gap-2 text-sm"><Repeat size={16} /> Reglas Fijas Activas</h3>
            <div className="flex flex-wrap gap-3">
              {recurringSchedules.map(r => (
                <div key={r.id} className="bg-white border border-lime-300 px-3 py-2 rounded-lg text-sm flex items-center gap-3 shadow-sm">
                  <span className="font-bold text-stone-700">Los {r.day} a las {r.time}hs</span>
                  <button onClick={() => onRemoveRecurring(r.id)} className="text-red-400 hover:text-red-600"><XCircle size={16} /></button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <section>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-stone-800">Agenda General</h2>
          <div className="flex bg-stone-200 p-1 rounded-lg">
            <button onClick={() => setViewMode('cards')} className={`p-1.5 rounded ${viewMode === 'cards' ? 'bg-white shadow-sm text-lime-600' : 'text-stone-500'}`} title="Vista de tarjetas">
              <ListTodo size={20} />
            </button>
            <button onClick={() => setViewMode('calendar')} className={`p-1.5 rounded ${viewMode === 'calendar' ? 'bg-white shadow-sm text-lime-600' : 'text-stone-500'}`} title="Vista de calendario">
              <LayoutGrid size={20} />
            </button>
          </div>
        </div>

        {viewMode === 'cards' ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {classes.map(c => <ClassCard key={c.id} c={c} users={users} onEnroll={onEnroll} onDelete={onDelete} onMarkAttendance={onMarkAttendance} />)}
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
            <div className="flex justify-between items-center p-4 bg-stone-50 border-b border-stone-200">
              <button onClick={() => shiftWeek(-7)} className="p-2 hover:bg-stone-200 rounded-full text-stone-600"><ChevronLeft size={24} /></button>
              <h3 className="font-bold text-lg text-stone-700 capitalize">
                Semana del {currentWeekStart.toLocaleDateString('es-ES', { day: 'numeric', month: 'short'})}
              </h3>
              <button onClick={() => shiftWeek(7)} className="p-2 hover:bg-stone-200 rounded-full text-stone-600"><ChevronRight size={24} /></button>
            </div>
            <div className="grid grid-cols-7 min-w-[800px] overflow-x-auto">
              {getDaysOfWeek().map(dayDate => {
                const dateStr = dayDate.toISOString().split('T')[0];
                const dayClasses = classes.filter(c => c.date === dateStr);
                const isToday = dateStr === todayStr;

                return (
                  <div key={dateStr} className={`border-r border-stone-200 last:border-0 min-h-[400px] ${isToday ? 'bg-lime-50/40' : ''}`}>
                    <div className={`text-center py-3 border-b border-stone-200 ${isToday ? 'bg-lime-100' : 'bg-stone-100'}`}>
                      <p className={`text-xs font-bold uppercase ${isToday ? 'text-lime-700' : 'text-stone-500'}`}>{dayDate.toLocaleDateString('es-ES', { weekday: 'short' })}</p>
                      <p className={`text-lg font-bold ${isToday ? 'text-lime-800' : 'text-stone-800'}`}>{dayDate.getDate()}</p>
                      {isToday && <span className="text-[10px] bg-lime-500 text-white px-2 py-0.5 rounded-full mt-1 inline-block font-bold">HOY</span>}
                    </div>
                    <div className="p-2 space-y-2">
                      {dayClasses.map(c => (
                        <div key={c.id} className="bg-lime-50 border border-lime-200 p-2 rounded-lg text-sm shadow-sm">
                          <div className="font-bold text-lime-800 mb-1">{c.time} hs</div>
                          <div className="text-xs text-stone-600 mb-2 font-medium">{c.attendees.length}/{c.maxCapacity} Alumnos</div>
                          <div className="flex flex-col gap-1">
                            {c.attendees.map(a => (
                              <span key={a} className="bg-white px-1.5 py-0.5 rounded shadow-sm text-xs capitalize truncate font-medium">{a}</span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function ClassCard({ c, users, onEnroll, onDelete, onMarkAttendance }) {
  const isPast = new Date(`${c.date}T${c.time}`) <= new Date();
  const availableUsers = users.filter(u => !c.attendees.includes(u.username) && !u.isArchived);

  return (
    <div className="bg-white p-5 rounded-2xl shadow-sm border border-stone-200 flex flex-col">
      <div className="flex justify-between items-start mb-3">
        <div>
          <p className="font-bold text-lg text-stone-800 capitalize">{formatDate(c.date)}</p>
          <p className="text-stone-600 flex items-center gap-1 text-sm font-bold"><Clock size={14} className="text-lime-600" /> {c.time} hs</p>
        </div>
        <button onClick={() => onDelete(c.id)} className="text-stone-400 hover:text-red-500 transition-colors bg-stone-100 hover:bg-red-50 p-2 rounded-lg"><Trash2 size={18} /></button>
      </div>

      <div className="bg-stone-50 rounded-xl p-3 border border-stone-100 mb-3 flex-1">
        <div className="flex justify-between text-sm mb-2">
          <span className="font-medium text-stone-600">Alumnos anotados:</span>
          <span className="font-black text-lime-600">{c.attendees.length} / {c.maxCapacity}</span>
        </div>
        
        {c.attendees.length === 0 ? (
           <p className="text-xs text-stone-400 italic font-medium">Nadie anotado</p>
        ) : (
          <div className="space-y-2">
            {c.attendees.map(att => {
              const status = c.attendance?.[att];
              return (
                <div key={att} className="flex justify-between items-center bg-white border border-stone-200 px-2 py-1.5 rounded-lg shadow-sm">
                  <span className="text-sm font-bold text-stone-700 capitalize">{att}</span>
                  {isPast ? (
                    <div className="flex gap-1">
                      <button onClick={() => onMarkAttendance(c.id, att, 'present')} className={`text-[10px] px-2 py-1 rounded font-black transition-colors ${status === 'present' ? 'bg-green-500 text-white' : 'bg-stone-100 text-stone-500 hover:bg-green-100 hover:text-green-700'}`}>P</button>
                      <button onClick={() => onMarkAttendance(c.id, att, 'absent')} className={`text-[10px] px-2 py-1 rounded font-black transition-colors ${status === 'absent' ? 'bg-red-500 text-white' : 'bg-stone-100 text-stone-500 hover:bg-red-100 hover:text-red-700'}`}>A</button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {!isPast && c.attendees.length < c.maxCapacity && (
        <div className="flex gap-2 mt-auto">
          <select id={`select-${c.id}`} className="w-full text-sm border border-stone-300 rounded-lg p-2 outline-none font-medium" defaultValue="">
            <option value="" disabled>Anotar extra...</option>
            {availableUsers.map(u => <option key={u.id} value={u.username}>{u.username} ({u.credits} cred)</option>)}
          </select>
          <button onClick={() => { const s = document.getElementById(`select-${c.id}`); if (s.value) onEnroll(c.id, s.value); }} className="bg-stone-800 hover:bg-stone-900 text-white px-3 py-2 rounded-lg text-sm font-bold">Anotar</button>
        </div>
      )}
    </div>
  );
}

function AdminAlumnos({ classes, users, onCreateUser, onUpdateCredits, onRenewMonth, onAddFixed, onRemoveFixed, onToggleArchiveUser, onDeleteUser, onUpdateNotes }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [credits, setCredits] = useState(4);
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (username && password) { 
      onCreateUser(username, password, credits, phone, age); 
      setUsername(''); setPassword(''); setCredits(4); setPhone(''); setAge('');
    }
  };

  const calculateAbsences = (uname) => {
    return classes.reduce((total, c) => total + (c.attendance?.[uname] === 'absent' ? 1 : 0), 0);
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.username.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTab = showArchived ? u.isArchived : !u.isArchived;
    return matchesSearch && matchesTab;
  });

  return (
    <div className="space-y-8">
      <section className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200">
        <h2 className="text-xl font-bold text-stone-800 mb-4 flex items-center gap-2"><UserPlus size={24} className="text-lime-600" /> Crear Nuevo Alumno</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div><label className="block text-xs font-bold text-stone-600 mb-1">Nombre</label><input type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full p-2 rounded-lg border border-stone-300 outline-none focus:border-lime-500 focus:ring-1 focus:ring-lime-500" required /></div>
            <div><label className="block text-xs font-bold text-stone-600 mb-1">Contraseña</label><input type="text" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-2 rounded-lg border border-stone-300 outline-none focus:border-lime-500 focus:ring-1 focus:ring-lime-500" required /></div>
            <div><label className="block text-xs font-bold text-stone-600 mb-1">Créditos</label><input type="number" min="0" value={credits} onChange={(e) => setCredits(e.target.value)} className="w-full p-2 rounded-lg border border-stone-300 outline-none focus:border-lime-500 focus:ring-1 focus:ring-lime-500" required /></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div><label className="block text-xs font-bold text-stone-600 mb-1">Teléfono (Opcional)</label><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Ej: 1123456789" className="w-full p-2 rounded-lg border border-stone-300 outline-none focus:border-lime-500 focus:ring-1 focus:ring-lime-500" /></div>
            <div><label className="block text-xs font-bold text-stone-600 mb-1">Edad (Opcional)</label><input type="number" min="0" value={age} onChange={(e) => setAge(e.target.value)} className="w-full p-2 rounded-lg border border-stone-300 outline-none focus:border-lime-500 focus:ring-1 focus:ring-lime-500" /></div>
            <div className="flex items-end"><button type="submit" className="w-full h-[42px] bg-lime-500 hover:bg-lime-600 text-white font-bold py-2 px-4 rounded-lg shadow-sm transition-colors">Registrar Alumno</button></div>
          </div>
        </form>
      </section>

      <section>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <h2 className="text-xl font-bold text-stone-800">Gestión de Alumnos</h2>
          
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
              <input type="text" placeholder="Buscar alumno..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-9 pr-4 py-2 bg-white rounded-lg border border-stone-300 focus:border-lime-500 focus:ring-1 focus:ring-lime-500 outline-none text-sm font-medium"/>
            </div>
            
            <div className="flex bg-stone-200 p-1 rounded-lg shrink-0">
              <button onClick={() => setShowArchived(false)} className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${!showArchived ? 'bg-white shadow-sm text-lime-700' : 'text-stone-500'}`}>Activos</button>
              <button onClick={() => setShowArchived(true)} className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${showArchived ? 'bg-white shadow-sm text-stone-600' : 'text-stone-500'}`}>Archivados</button>
            </div>
          </div>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-stone-200 text-center">
            <p className="text-stone-500 font-medium">No se encontraron alumnos en esta categoría.</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredUsers.map(u => {
              const absences = calculateAbsences(u.username);
              const isExpired = u.creditExpirationDate && new Date(u.creditExpirationDate) < new Date(new Date().toISOString().split('T')[0]);

              return (
                <div key={u.id} className={`p-5 rounded-2xl shadow-sm border flex flex-col ${u.isArchived ? 'bg-stone-50 border-stone-200 opacity-80' : 'bg-white border-stone-200'}`}>
                  <div className="flex justify-between items-start border-b border-stone-100 pb-4 mb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-lg text-stone-800 capitalize flex items-center gap-2"><User size={18} className="text-lime-600"/> {u.username}</h3>
                        {u.isArchived && <span className="text-[10px] bg-stone-300 text-stone-700 px-2 py-0.5 rounded-full font-black">ARCHIVADO</span>}
                      </div>
                      {/* SEGURIDAD: Eliminada la visualización de la contraseña en texto plano */}
                      <p className="text-xs text-stone-400 mt-1 flex items-center gap-1"><Lock size={12}/> Contraseña Encriptada</p>
                      
                      {(u.phone || u.age) && (
                        <p className="text-xs text-stone-500 mt-1 font-medium">
                          {u.age && <span>Edad: {u.age} años</span>}
                          {u.age && u.phone && <span> | </span>}
                          {u.phone && <span>Tel: {u.phone}</span>}
                        </p>
                      )}

                      <div className="mt-2 text-xs space-y-1">
                        <p className="text-stone-600 font-medium"><span className="font-black text-red-500">{absences}</span> Faltas computadas</p>
                        <p className="text-stone-600 font-medium"><span className="font-black text-orange-500">{u.cancellations || 0}</span> Cancelaciones</p>
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-end">
                      <span className={`px-3 py-1 rounded-full text-sm font-black mb-1 ${u.credits > 0 ? 'bg-lime-100 text-lime-800' : 'bg-red-100 text-red-800'}`}>
                        {u.credits} Créditos
                      </span>
                      <p className={`text-[10px] font-bold mb-2 ${isExpired ? 'text-red-500' : 'text-stone-500'}`}>
                        Vencen: {u.creditExpirationDate ? formatDate(u.creditExpirationDate).split(',')[1] : 'Sin fecha'}
                      </p>
                      
                      {!u.isArchived && (
                        <>
                          <div className="flex gap-1 mb-2">
                            <button onClick={() => onUpdateCredits(u.username, -1)} className="bg-stone-100 hover:bg-stone-200 w-7 h-7 rounded flex items-center justify-center font-black text-stone-600" title="Restar 1">-</button>
                            <button onClick={() => onUpdateCredits(u.username, 1)} className="bg-stone-100 hover:bg-stone-200 w-7 h-7 rounded flex items-center justify-center font-black text-stone-600" title="Sumar 1 sin cambiar fecha">+</button>
                          </div>
                          <button onClick={() => onRenewMonth(u.username, 4)} className="w-full bg-lime-500 hover:bg-lime-600 text-white px-2 py-1.5 rounded-lg text-xs font-bold shadow-sm transition-colors">
                            +4 (Renovar Mes)
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {!u.isArchived ? (
                    <>
                      <div className="mb-3">
                        <label className="text-[11px] uppercase font-black text-stone-400 flex items-center gap-1 mb-1"><FileText size={12} /> Ficha Privada</label>
                        <textarea 
                          className="w-full text-sm p-2 border border-yellow-200 rounded-lg bg-yellow-50/50 outline-none focus:border-yellow-400 focus:bg-yellow-50 transition-colors resize-none text-stone-700 font-medium"
                          rows="2" placeholder="Ej: Dolor lumbar..." defaultValue={u.privateNotes} onBlur={(e) => onUpdateNotes(u.username, e.target.value)}
                        />
                      </div>

                      <div className="flex-1 bg-stone-50 p-3 rounded-xl border border-stone-100 mb-3">
                        <h4 className="text-sm font-bold text-stone-700 mb-2 flex items-center gap-1"><CalendarDays size={16} className="text-stone-400"/> Fijos (4 Semanas)</h4>
                        <div className="flex flex-wrap gap-2 mb-3 min-h-[32px]">
                          {(u.fixedSchedules || []).length === 0 ? <span className="text-xs text-stone-400 italic font-medium">No tiene fijos</span> : (u.fixedSchedules || []).map((s, idx) => (
                            <div key={idx} className="bg-lime-100 border border-lime-200 text-lime-800 text-xs px-2 py-1 rounded-md flex items-center gap-2">
                              <span className="font-bold">{s.day} {s.time}</span>
                              <button onClick={() => onRemoveFixed(u.username, s.day, s.time)} className="text-lime-600 hover:text-red-600"><XCircle size={14} /></button>
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-2 mt-auto">
                          <select id={`day-${u.username}`} className="text-xs border border-stone-300 rounded-md p-1.5 flex-1 outline-none font-bold"><option value="Lunes">Lun</option><option value="Martes">Mar</option><option value="Miércoles">Mié</option><option value="Jueves">Jue</option><option value="Viernes">Vie</option><option value="Sábado">Sáb</option></select>
                          <input type="time" id={`time-${u.username}`} className="text-xs border border-stone-300 rounded-md p-1.5 w-20 outline-none font-bold" required />
                          <button onClick={() => { const d = document.getElementById(`day-${u.username}`).value; const t = document.getElementById(`time-${u.username}`).value; if(t) onAddFixed(u.username, d, t); }} className="bg-stone-800 text-white px-3 py-1.5 rounded-md text-xs font-bold">Asignar</button>
                        </div>
                      </div>
                      
                      <button onClick={() => onToggleArchiveUser(u.username)} className="flex items-center justify-center gap-2 w-full py-2 bg-white border border-stone-200 text-stone-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg text-sm font-bold transition-colors">
                        <Archive size={16} /> Archivar Alumno
                      </button>
                    </>
                  ) : (
                    <div className="flex gap-2 mt-auto">
                      <button onClick={() => onToggleArchiveUser(u.username)} className="flex items-center justify-center gap-2 flex-1 py-3 bg-stone-800 hover:bg-stone-900 text-white rounded-lg text-sm font-bold transition-colors">
                        <ArchiveRestore size={18} /> Restaurar
                      </button>
                      <button onClick={() => setDeleteConfirm(u.username)} className="flex items-center justify-center px-4 py-3 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition-colors" title="Eliminar permanentemente">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Modal Confirmar Eliminación */}
        {deleteConfirm && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl">
              <div className="flex items-center gap-3 text-red-600 mb-4"><AlertTriangle size={32} /><h3 className="text-xl font-black">Eliminar Alumno</h3></div>
              <p className="text-stone-600 mb-6 font-medium">
                ¿Estás segura de que quieres eliminar permanentemente a <strong className="capitalize text-stone-800">{deleteConfirm}</strong>?<br/><br/>
                Esta acción no se puede deshacer y borrará todo su historial.
              </p>
              <div className="flex gap-3 justify-end">
                <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 rounded-xl font-bold text-stone-600 bg-stone-100 hover:bg-stone-200 transition-colors">Cancelar</button>
                <button onClick={() => { onDeleteUser(deleteConfirm); setDeleteConfirm(null); }} className="px-4 py-2 rounded-xl font-bold text-white bg-red-600 hover:bg-red-700 transition-colors">Sí, Eliminar</button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function AdminEstadisticas({ classes }) {
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  });

  const availableMonths = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    availableMonths.push({ value, label: label.charAt(0).toUpperCase() + label.slice(1) });
  }

  const monthClasses = classes.filter(c => {
    const isSameMonth = c.date.startsWith(selectedMonth);
    const isPastOrToday = new Date(`${c.date}T${c.time}`) <= new Date();
    return isSameMonth && isPastOrToday;
  });

  const totalClasses = monthClasses.length;
  let totalCapacity = 0;
  let totalAttendees = 0;
  let totalPresents = 0;
  let totalAbsents = 0;

  monthClasses.forEach(c => {
    totalCapacity += c.maxCapacity;
    totalAttendees += c.attendees.length;
    c.attendees.forEach(a => {
      if (c.attendance?.[a] === 'present') totalPresents++;
      if (c.attendance?.[a] === 'absent') totalAbsents++;
    });
  });

  const occupancyRate = totalCapacity > 0 ? Math.round((totalAttendees / totalCapacity) * 100) : 0;
  const attendanceRate = totalAttendees > 0 ? Math.round((totalPresents / totalAttendees) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-800 flex items-center gap-2"><BarChart3 className="text-lime-600"/> Rendimiento Mensual</h2>
          <p className="text-sm text-stone-500 mt-1 font-medium">Evalúa la asistencia y ocupación de las clases que ya se dictaron.</p>
        </div>
        <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="bg-stone-50 border border-stone-300 text-stone-700 font-bold py-2 px-4 rounded-xl outline-none focus:border-lime-500 capitalize">
          {availableMonths.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col justify-center">
          <p className="text-sm font-bold text-stone-500 mb-1">Clases Dictadas</p>
          <p className="text-3xl font-black text-stone-800">{totalClasses}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-sm font-bold text-stone-500 mb-1">Lugares Ocupados</p>
          <p className="text-3xl font-black text-lime-600">{totalAttendees} <span className="text-sm text-stone-400 font-bold">/ {totalCapacity}</span></p>
          <div className="w-full bg-stone-100 h-2 rounded-full mt-2 overflow-hidden">
            <div className="bg-lime-500 h-full transition-all" style={{ width: `${occupancyRate}%` }}></div>
          </div>
          <p className="text-xs text-stone-400 mt-1 font-medium">{occupancyRate}% de ocupación total</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-green-200 bg-green-50/30 shadow-sm flex flex-col justify-center">
          <p className="text-sm font-bold text-green-700 mb-1">Asistencias (Presentes)</p>
          <p className="text-3xl font-black text-green-700">{totalPresents}</p>
          <p className="text-xs text-green-600 mt-2 font-medium">{attendanceRate}% de los anotados vinieron</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-red-200 bg-red-50/30 shadow-sm flex flex-col justify-center">
          <p className="text-sm font-bold text-red-700 mb-1">Inasistencias (Ausentes)</p>
          <p className="text-3xl font-black text-red-700">{totalAbsents}</p>
          <p className="text-xs text-red-600 mt-2 font-medium">Lugares perdidos</p>
        </div>
      </div>
    </div>
  );
}

// ... COMPONENTES DEL CLIENTE ...
function ClientDashboard({ classes, user, onBook, onCancel }) {
  const hasCredits = user.credits > 0;
  const [cancelWarning, setCancelWarning] = useState({ show: false, classId: null });
  const [bookingConfirm, setBookingConfirm] = useState({ show: false, classData: null });
  const [activeTab, setActiveTab] = useState('upcoming');
  const [viewMode, setViewMode] = useState('cards');

  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const d = new Date();
    const dw = d.getDay() || 7;
    d.setHours(-24 * (dw - 1));
    return d;
  });

  const shiftWeek = (days) => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(newDate.getDate() + days);
    setCurrentWeekStart(newDate);
  };

  const getDaysOfWeek = () => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(currentWeekStart);
      d.setDate(d.getDate() + i);
      days.push(d);
    }
    return days;
  };

  const handleCancelClick = (c) => {
    const classDateTime = new Date(`${c.date}T${c.time}:00`);
    const diffHours = (classDateTime - new Date()) / (1000 * 60 * 60);
    if (diffHours > 0 && diffHours < 12) setCancelWarning({ show: true, classId: c.id });
    else onCancel(c.id, true); 
  };

  const confirmLateCancel = () => { onCancel(cancelWarning.classId, false); setCancelWarning({ show: false, classId: null }); };
  const confirmBooking = () => { onBook(bookingConfirm.classData.id); setBookingConfirm({ show: false, classData: null }); };

  const handleGridCellClick = (c) => {
    const isBooked = c.attendees.includes(user.username);
    const isFull = c.attendees.length >= c.maxCapacity;

    if (isBooked) handleCancelClick(c);
    else if (!isFull && hasCredits) setBookingConfirm({ show: true, classData: c });
  };

  const now = new Date();
  const allEnrolledClasses = classes.filter(c => c.attendees.includes(user.username));
  const upcomingEnrolled = allEnrolledClasses.filter(c => new Date(`${c.date}T${c.time}`) > now);
  const pastHistory = allEnrolledClasses.filter(c => new Date(`${c.date}T${c.time}`) <= now).sort((a,b) => new Date(b.date) - new Date(a.date));
  
  const availableClasses = classes.filter(c => new Date(`${c.date}T${c.time}`) > now && c.attendees.length < c.maxCapacity && !c.attendees.includes(user.username));
  const calendarClasses = classes.filter(c => new Date(`${c.date}T${c.time}`) > now && (c.attendees.includes(user.username) || c.attendees.length < c.maxCapacity));

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-6">
      <div>
        <div className={`p-6 rounded-2xl shadow-sm border flex items-center justify-between gap-4 ${hasCredits ? 'bg-white border-lime-200' : 'bg-red-50 border-red-200'}`}>
          <div className="flex items-center gap-4">
            <div className={`p-4 rounded-full ${hasCredits ? 'bg-lime-100 text-lime-600' : 'bg-red-100 text-red-600'}`}><CreditCard size={32} /></div>
            <div>
              <h2 className="text-xl font-black text-stone-800">Tienes <span className={hasCredits ? 'text-lime-600' : 'text-red-600'}>{user.credits}</span> créditos</h2>
              <p className="text-stone-600 text-sm mt-1 font-medium">{hasCredits ? 'Reserva tus próximas clases.' : 'Comunícate para renovar tu mes.'}</p>
            </div>
          </div>
          {user.creditExpirationDate && (
            <div className="text-right bg-stone-50 p-3 rounded-xl border border-stone-100 hidden sm:block">
              <p className="text-xs text-stone-500 font-bold">Vencimiento</p>
              <p className="text-sm font-black text-stone-800">{formatDate(user.creditExpirationDate)}</p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 mt-3 px-1">
          <a href="https://maps.app.goo.gl/p5Kj5zBVQ3KxnyVJ6" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs font-bold text-stone-600 bg-stone-200/50 hover:bg-stone-200 px-3 py-2 rounded-lg transition-colors">
            <MapPin size={16} className="text-lime-600" /> Ubicación
          </a>
          <a href="https://api.whatsapp.com/send/?phone=%2B541158621695&text&type=phone_number&app_absent=0&utm_source=ig" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs font-bold text-stone-600 bg-stone-200/50 hover:bg-stone-200 px-3 py-2 rounded-lg transition-colors">
            <MessageCircle size={16} className="text-green-500" /> WhatsApp
          </a>
          <a href="https://www.instagram.com/Kinesio_salud" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs font-bold text-stone-600 bg-stone-200/50 hover:bg-stone-200 px-3 py-2 rounded-lg transition-colors">
            <Instagram size={16} className="text-pink-500" /> Instagram
          </a>
        </div>
      </div>

      <div className="flex gap-2 bg-stone-200 p-1.5 rounded-xl w-fit">
        <button onClick={() => setActiveTab('upcoming')} className={`px-6 py-2 rounded-lg font-bold text-sm transition-all flex items-center gap-2 ${activeTab === 'upcoming' ? 'bg-white text-lime-700 shadow-md' : 'text-stone-600'}`}><CalendarDays size={18}/> Próximos Turnos</button>
        <button onClick={() => setActiveTab('history')} className={`px-6 py-2 rounded-lg font-bold text-sm transition-all flex items-center gap-2 ${activeTab === 'history' ? 'bg-white text-lime-700 shadow-md' : 'text-stone-600'}`}><History size={18}/> Mi Historial</button>
      </div>

      {activeTab === 'upcoming' ? (
        <>
          <div className="flex justify-between items-center mt-6 mb-4 border-b pb-2">
            <h3 className="font-bold text-lg text-stone-800">Agenda Disponible</h3>
            <div className="flex bg-stone-200 p-1 rounded-lg">
              <button onClick={() => setViewMode('cards')} className={`p-1.5 rounded ${viewMode === 'cards' ? 'bg-white shadow-sm text-lime-600' : 'text-stone-500'}`} title="Vista de tarjetas"><ListTodo size={20} /></button>
              <button onClick={() => setViewMode('calendar')} className={`p-1.5 rounded ${viewMode === 'calendar' ? 'bg-white shadow-sm text-lime-600' : 'text-stone-500'}`} title="Vista de calendario semanal"><LayoutGrid size={20} /></button>
            </div>
          </div>

          {viewMode === 'cards' ? (
            <>
              {upcomingEnrolled.length > 0 && (
                <>
                  <h4 className="font-black text-stone-600 mb-3">Tus Reservas</h4>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-8">
                    {upcomingEnrolled.map(c => (
                      <div key={c.id} className="bg-lime-50 border-lime-300 shadow-md p-5 rounded-2xl border flex flex-col h-full justify-between">
                        <div>
                          <p className="font-bold text-lg text-stone-800 capitalize">{formatDate(c.date)}</p>
                          <p className="text-stone-600 flex items-center gap-1 text-sm mt-1 font-bold"><Clock size={16} className="text-lime-600" /> {c.time} hs</p>
                          <div className="mt-4 mb-4"><span className="inline-flex items-center gap-1 text-sm font-bold text-lime-800 bg-lime-200 px-3 py-1 rounded-full"><CheckCircle size={16} /> Lugar reservado</span></div>
                        </div>
                        <button onClick={() => handleCancelClick(c)} className="w-full flex items-center justify-center gap-2 bg-white border-2 border-red-200 text-red-600 hover:bg-red-50 font-bold py-2 rounded-lg text-sm mt-auto transition-colors">
                          <XCircle size={18} /> Cancelar Turno
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <h4 className="font-black text-stone-600 mb-3">Turnos Libres</h4>
              {availableClasses.length === 0 ? <p className="text-stone-500 bg-white p-6 rounded-2xl text-center shadow-sm border font-medium">No hay clases con cupo por ahora.</p> : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {availableClasses.map(c => (
                    <div key={c.id} className="bg-white border-stone-200 shadow-sm p-5 rounded-2xl border flex flex-col h-full justify-between">
                      <div>
                        <p className="font-bold text-lg text-stone-800 capitalize">{formatDate(c.date)}</p>
                        <p className="text-stone-600 flex items-center gap-1 text-sm mt-1 font-bold"><Clock size={16} className="text-lime-600" /> {c.time} hs</p>
                        <div className="mt-4 mb-4"><span className="text-xs font-black px-3 py-1.5 rounded-full bg-stone-100 text-stone-600">{c.maxCapacity - c.attendees.length} lugares disp.</span></div>
                      </div>
                      <button onClick={() => setBookingConfirm({ show: true, classData: c })} disabled={!hasCredits} className={`w-full font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2 mt-auto transition-colors ${!hasCredits ? 'bg-stone-200 text-stone-400 cursor-not-allowed' : 'bg-lime-500 hover:bg-lime-600 text-white shadow-md'}`}>
                        {!hasCredits ? 'Sin créditos' : 'Reservar (-1 Crédito)'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
              <div className="flex justify-between items-center p-4 bg-stone-50 border-b border-stone-200">
                <button onClick={() => shiftWeek(-7)} className="p-2 hover:bg-stone-200 rounded-full text-stone-600"><ChevronLeft size={24} /></button>
                <h3 className="font-bold text-lg text-stone-700 capitalize">
                  Semana del {currentWeekStart.toLocaleDateString('es-ES', { day: 'numeric', month: 'short'})}
                </h3>
                <button onClick={() => shiftWeek(7)} className="p-2 hover:bg-stone-200 rounded-full text-stone-600"><ChevronRight size={24} /></button>
              </div>
              <div className="grid grid-cols-7 min-w-[800px] overflow-x-auto">
                {getDaysOfWeek().map(dayDate => {
                  const dateStr = dayDate.toISOString().split('T')[0];
                  const dayClasses = calendarClasses.filter(c => c.date === dateStr);
                  const isToday = dateStr === todayStr;

                  return (
                    <div key={dateStr} className={`border-r border-stone-200 last:border-0 min-h-[400px] ${isToday ? 'bg-lime-50/40' : ''}`}>
                      <div className={`text-center py-3 border-b border-stone-200 ${isToday ? 'bg-lime-100' : 'bg-stone-100'}`}>
                        <p className={`text-xs font-bold uppercase ${isToday ? 'text-lime-700' : 'text-stone-500'}`}>{dayDate.toLocaleDateString('es-ES', { weekday: 'short' })}</p>
                        <p className={`text-lg font-black ${isToday ? 'text-lime-800' : 'text-stone-800'}`}>{dayDate.getDate()}</p>
                        {isToday && <span className="text-[10px] bg-lime-600 text-white px-2 py-0.5 rounded-full mt-1 inline-block shadow-sm font-bold">HOY</span>}
                      </div>
                      <div className="p-2 space-y-2">
                        {dayClasses.map(c => {
                          const isBooked = c.attendees.includes(user.username);
                          const isFull = c.attendees.length >= c.maxCapacity;
                          const spotsLeft = c.maxCapacity - c.attendees.length;

                          let cellStyle = "bg-white border-stone-200 hover:border-lime-400 cursor-pointer shadow-sm";
                          if (isBooked) cellStyle = "bg-lime-100 border-lime-500 cursor-pointer shadow-md";
                          else if (isFull || !hasCredits) cellStyle = "bg-stone-100 border-stone-200 opacity-60 cursor-not-allowed";

                          return (
                            <div key={c.id} onClick={() => handleGridCellClick(c)} className={`p-2 rounded-lg text-sm border transition-all ${cellStyle}`} title={isBooked ? "Toca para cancelar" : "Toca para agendar"}>
                              <div className={`font-black ${isBooked ? 'text-lime-900' : 'text-stone-800'}`}>{c.time} hs</div>
                              {isBooked ? (
                                <div className="text-[11px] text-lime-800 font-bold flex items-center gap-1 mt-1"><CheckCircle size={12}/> Reservado</div>
                              ) : isFull ? (
                                <div className="text-[11px] text-red-600 mt-1 font-bold">Lleno</div>
                              ) : (
                                <div className="text-[11px] text-stone-500 mt-1 font-bold">{spotsLeft} disp.</div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden mt-6">
          <div className="p-4 bg-lime-50 border-b border-stone-200 flex items-center gap-3">
            <Award size={24} className="text-lime-600" />
            <p className="font-black text-lime-800">¡Has participado en {pastHistory.length} clases!</p>
          </div>
          {pastHistory.length === 0 ? <p className="p-6 text-center text-stone-500 font-medium">Aún no tienes clases completadas.</p> : (
            <ul className="divide-y divide-stone-100">
              {pastHistory.map(c => {
                const status = c.attendance?.[user.username];
                return (
                  <li key={c.id} className="p-4 flex justify-between items-center hover:bg-stone-50">
                    <div>
                      <p className="font-bold text-stone-800 capitalize">{formatDate(c.date)}</p>
                      <p className="text-sm text-stone-500 font-bold">{c.time} hs</p>
                    </div>
                    <div>
                      {!status && <span className="text-xs font-bold bg-stone-100 text-stone-500 px-2 py-1 rounded">Asistencia pdte.</span>}
                      {status === 'present' && <span className="text-xs font-black bg-green-100 text-green-700 px-3 py-1 rounded-full flex items-center gap-1"><CheckCircle size={12}/> Presente</span>}
                      {status === 'absent' && <span className="text-xs font-black bg-red-100 text-red-700 px-3 py-1 rounded-full flex items-center gap-1"><XCircle size={12}/> Ausente</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Modal Confirmar Reserva */}
      {bookingConfirm.show && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-xl font-black text-stone-800 mb-2">Confirmar Reserva</h3>
            <p className="text-stone-600 mb-6 font-medium">
              ¿Quieres reservar tu lugar para el <strong className="capitalize text-stone-800">{formatDate(bookingConfirm.classData.date)}</strong> a las <strong className="text-stone-800">{bookingConfirm.classData.time}hs</strong>?<br/><br/>
              Se descontará 1 crédito.
            </p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setBookingConfirm({ show: false, classData: null })} className="px-4 py-2 rounded-xl font-bold text-stone-600 bg-stone-100 hover:bg-stone-200 transition-colors">Cancelar</button>
              <button onClick={confirmBooking} className="px-4 py-2 rounded-xl font-bold text-white bg-lime-500 hover:bg-lime-600 transition-colors">Sí, Agendar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Advertencia de Cancelación Tardía */}
      {cancelWarning.show && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-center gap-3 text-red-600 mb-4"><AlertTriangle size={32} /><h3 className="text-xl font-black">Aviso de Cancelación</h3></div>
            <p className="text-stone-600 mb-6 font-medium">Estás cancelando con <strong>menos de 12 horas</strong> de anticipación. Según las políticas del estudio, si confirmas <strong>perderás el crédito</strong>.<br/><br/>¿Deseas cancelar?</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setCancelWarning({ show: false, classId: null })} className="px-4 py-2 rounded-xl font-bold text-stone-600 bg-stone-100 hover:bg-stone-200 transition-colors">Mantener lugar</button>
              <button onClick={confirmLateCancel} className="px-4 py-2 rounded-xl font-bold text-white bg-red-600 hover:bg-red-700 transition-colors">Sí, perder crédito</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Función auxiliar
function formatDate(dateString) {
  const options = { weekday: 'long', day: 'numeric', month: 'short' };
  return new Date(dateString + 'T00:00:00').toLocaleDateString('es-ES', options);
}
