export type RosterCategory = 'locutor' | 'creador' | 'ambos'

export interface RosterSocial {
  label: string
  url: string
}

export interface RosterMember {
  id: string
  name: string
  category: RosterCategory
  roleLabel: string
  showOrTopic: string
  bio: string
  schedule?: string
  avatar?: string
  socials?: RosterSocial[]
}

/**
 * Listado oficial de locutores y creadores de contenido de Evolución TV / Radio.
 * Edita o agrega perfiles aquí para actualizar la página /locutores.
 */
export const rosterMembers: RosterMember[] = [
  {
    id: 'cabina-central',
    name: 'Equipo de Cabina',
    category: 'locutor',
    roleLabel: 'Locución en Vivo',
    showOrTopic: 'Evolución Radio 24/7',
    bio: 'Selección musical independiente, cápsulas informativas y acompañamiento continuo al aire.',
    schedule: 'Transmisión continua'
  },
  {
    id: 'cultura-sonora',
    name: 'Voces Alternativas',
    category: 'locutor',
    roleLabel: 'Locutor Invitado',
    showOrTopic: 'Escena Local y Música Emergente',
    bio: 'Entrevistas, estrenos y espacios dedicados al talento independiente y proyectos musicales.',
    schedule: 'Programación especial'
  },
  {
    id: 'creadores-digitales',
    name: 'Creadores Evolución',
    category: 'creador',
    roleLabel: 'Creadores de Contenido',
    showOrTopic: 'Video, Opinión y Cultura Digital',
    bio: 'Producciones originales, análisis de coyuntura, reportajes y formatos digitales para la comunidad.',
    schedule: 'Contenido semanal'
  }
]
