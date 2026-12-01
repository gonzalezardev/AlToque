export const INSTRUMENTS = [
  'Batería', 'Bajo', 'Guitarra', 'Voz', 'Teclado', 'Percusión',
  'Saxo', 'Trompeta', 'Violín', 'Otro',
];

export const ZONES = [
  'Almagro', 'Balvanera', 'Belgrano', 'Boedo', 'Caballito', 'Chacarita', 'Colegiales',
  'Flores', 'Floresta', 'Liniers', 'Núñez', 'Palermo', 'Parque Patricios', 'Recoleta',
  'San Cristóbal', 'San Telmo', 'Villa Crespo', 'Villa del Parque', 'Villa Devoto',
  'Villa Urquiza', 'GBA Norte', 'GBA Oeste', 'GBA Sur', 'La Plata', 'Otro',
];

export const BAND_TO_MUSICIAN_TAGS = [
  { id: 'puntual', label: 'Puntual' },
  { id: 'temas_sabidos', label: 'Temas sabidos' },
  { id: 'buena_onda', label: 'Buena onda' },
  { id: 'buen_nivel', label: 'Buen nivel' },
];

export const MUSICIAN_TO_BAND_TAGS = [
  { id: 'puntuales', label: 'Puntuales' },
  { id: 'organizados', label: 'Organizados' },
  { id: 'buena_onda', label: 'Buena onda' },
  { id: 'cumplieron_lo_pactado', label: 'Cumplieron lo pactado' },
];

export const TAG_LABELS = Object.fromEntries(
  [...BAND_TO_MUSICIAN_TAGS, ...MUSICIAN_TO_BAND_TAGS].map((t) => [t.id, t.label])
);

export const EMPTY_TAGS_COUNT = {
  puntual: 0, temas_sabidos: 0, buena_onda: 0, buen_nivel: 0,
  puntuales: 0, organizados: 0, cumplieron_lo_pactado: 0,
};
