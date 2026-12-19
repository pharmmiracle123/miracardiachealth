// One list of doctors shared by the app home and the admin price page.
export const ADMINS = ['onyekamiracle08@gmail.com', 'onyekaudechukwum@gmail.com'];
export const DOCTORS = [
  { name: 'Onyeka-Udechukwu Miracle', specialty: 'General Practitioner', email: 'onyekamiracle08@gmail.com', experience: 15, emoji: '👨‍⚕️' },
  { name: 'Dr. Emeka Okoro', specialty: 'Cardiologist', email: 'onyekamiracle08@gmail.com', experience: 12, emoji: '❤️' },
  { name: 'Dr. Ada Nwosu', specialty: 'Pediatrician', email: 'onyekamiracle08@gmail.com', experience: 10, emoji: '🧒' },
  { name: 'Dr. Chioma Eze', specialty: 'Dermatologist', email: 'onyekamiracle08@gmail.com', experience: 9, emoji: '👩‍⚕️' },
  { name: 'Timinimi Robinson Dinbai', specialty: 'Physiotherapist', email: 'rtiminimi@gmail.com', experience: 25, emoji: '💪' }
];
export const pkey = d => (d.email + '_' + d.name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
