// PROTOTYPE - NOT FOR PRODUCTION
// Question: Colpire un pallone pesante con un'auto di lusso, con turbo e salto, è divertente per una partita di tre minuti contro un'IA?
// Date: 2026-11-24
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Units: distances in world units (an auto e' lunga ~100), time in seconds, speeds in units/s.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- Partita
  match_time:        { value: 180, min: 30, max: 600, step: 10 },  // s, durata regolamentare
  countdown:         { value: 3, min: 1, max: 5, step: 1 },        // s, conto alla rovescia del calcio d'inizio
  goal_celebration:  { value: 3.2, min: 1, max: 6, step: 0.1 },    // s, festa dopo il gol
  slowmo_time:       { value: 0.9, min: 0, max: 2, step: 0.05 },   // s, rallentatore dopo il gol
  slowmo_scale:      { value: 0.3, min: 0.1, max: 1, step: 0.05 }, // velocita' del tempo nel rallentatore
  transition_time:   { value: 0.7, min: 0.2, max: 2, step: 0.05 }, // s, dissolvenza tra le schermate

  // ---- Arena (world units)
  arena_len:   { value: 1250, min: 600, max: 1600, step: 10 },  // meta' lunghezza (centro -> linea di porta)
  arena_wid:   { value: 800, min: 400, max: 1100, step: 10 },   // meta' larghezza
  arena_corner:{ value: 250, min: 0, max: 400, step: 10 },     // smusso degli angoli
  wall_height: { value: 90, min: 30, max: 200, step: 5 },      // altezza visiva dei vetri
  goal_half:   { value: 200, min: 100, max: 320, step: 5 },    // meta' larghezza della porta
  goal_depth:  { value: 160, min: 110, max: 260, step: 5 },    // profondita' della porta
  goal_height: { value: 180, min: 110, max: 300, step: 5 },    // altezza traversa
  ceiling:     { value: 820, min: 300, max: 1200, step: 10 },  // soffitto invisibile per il pallone

  // ---- Auto (valori base; i modelli li moltiplicano)
  car_radius:      { value: 38, min: 20, max: 60, step: 1 },     // raggio di collisione
  car_mass:        { value: 3, min: 1, max: 8, step: 0.1 },      // massa rispetto al pallone (=1)
  car_accel:       { value: 1150, min: 300, max: 3000, step: 50 },
  car_max_speed:   { value: 1150, min: 400, max: 2500, step: 25 },
  car_reverse_max: { value: 520, min: 100, max: 1200, step: 20 },
  car_brake:       { value: 2600, min: 500, max: 6000, step: 100 },
  car_drag:        { value: 0.6, min: 0, max: 3, step: 0.05 },   // 1/s, rallentamento senza gas
  car_grip:        { value: 7.5, min: 1, max: 20, step: 0.5 },   // 1/s, quanto in fretta muore la derapata
  car_steer:       { value: 3.1, min: 1, max: 6, step: 0.1 },    // rad/s di sterzata a velocita' piena
  car_air_steer:   { value: 2.4, min: 0, max: 6, step: 0.1 },    // rad/s di rotazione in aria
  gravity:         { value: 1700, min: 500, max: 4000, step: 50 },
  jump_speed:      { value: 760, min: 200, max: 1600, step: 20 }, // G77 3.17: salto piu' alto
  dodge_speed:     { value: 760, min: 200, max: 1600, step: 20 }, // spinta del tuffo (doppio salto)
  dodge_up:        { value: 240, min: 0, max: 800, step: 20 },
  dodge_window:    { value: 1.3, min: 0.3, max: 3, step: 0.1 },  // s, tempo per il secondo salto

  // ---- Modelli: moltiplicatori (vicini a 1 per tenere la sfida equa)
  m0_accel: { value: 1.05, min: 0.6, max: 1.4, step: 0.01 }, // Tempesta
  m0_speed: { value: 1.06, min: 0.7, max: 1.3, step: 0.01 },
  m0_steer: { value: 1.02, min: 0.6, max: 1.4, step: 0.01 },
  m0_mass:  { value: 0.96, min: 0.5, max: 1.8, step: 0.01 },
  m1_accel: { value: 1.02, min: 0.6, max: 1.4, step: 0.01 }, // Neon GT
  m1_speed: { value: 1.04, min: 0.7, max: 1.3, step: 0.01 },
  m1_steer: { value: 1.03, min: 0.6, max: 1.4, step: 0.01 },
  m1_mass:  { value: 0.97, min: 0.5, max: 1.8, step: 0.01 },
  m2_accel: { value: 1.03, min: 0.6, max: 1.4, step: 0.01 }, // Riviera
  m2_speed: { value: 1.02, min: 0.7, max: 1.3, step: 0.01 },
  m2_steer: { value: 1.08, min: 0.6, max: 1.4, step: 0.01 },
  m2_mass:  { value: 0.90, min: 0.5, max: 1.8, step: 0.01 },
  m3_accel: { value: 0.90, min: 0.6, max: 1.4, step: 0.01 }, // Titano
  m3_speed: { value: 0.95, min: 0.7, max: 1.3, step: 0.01 },
  m3_steer: { value: 0.88, min: 0.6, max: 1.4, step: 0.01 },
  m3_mass:  { value: 1.40, min: 0.5, max: 1.8, step: 0.01 },
  m4_accel: { value: 1.00, min: 0.6, max: 1.4, step: 0.01 }, // Imperiale
  m4_speed: { value: 1.05, min: 0.7, max: 1.3, step: 0.01 },
  m4_steer: { value: 0.98, min: 0.6, max: 1.4, step: 0.01 },
  m4_mass:  { value: 1.05, min: 0.5, max: 1.8, step: 0.01 },
  m5_accel: { value: 1.04, min: 0.6, max: 1.4, step: 0.01 }, // Artica
  m5_speed: { value: 0.98, min: 0.7, max: 1.3, step: 0.01 },
  m5_steer: { value: 1.10, min: 0.6, max: 1.4, step: 0.01 },
  m5_mass:  { value: 0.98, min: 0.5, max: 1.8, step: 0.01 },
  m6_accel: { value: 1.08, min: 0.6, max: 1.4, step: 0.01 }, // Smeraldo
  m6_speed: { value: 1.04, min: 0.7, max: 1.3, step: 0.01 },
  m6_steer: { value: 1.00, min: 0.6, max: 1.4, step: 0.01 },
  m6_mass:  { value: 0.94, min: 0.5, max: 1.8, step: 0.01 },
  m7_accel: { value: 1.00, min: 0.6, max: 1.4, step: 0.01 }, // Scarlatta
  m7_speed: { value: 1.08, min: 0.7, max: 1.3, step: 0.01 },
  m7_steer: { value: 0.96, min: 0.6, max: 1.4, step: 0.01 },
  m7_mass:  { value: 1.00, min: 0.5, max: 1.8, step: 0.01 },
  m8_accel: { value: 1.02, min: 0.6, max: 1.4, step: 0.01 }, // Ramata
  m8_speed: { value: 1.00, min: 0.7, max: 1.3, step: 0.01 },
  m8_steer: { value: 1.02, min: 0.6, max: 1.4, step: 0.01 },
  m8_mass:  { value: 1.04, min: 0.5, max: 1.8, step: 0.01 },
  m9_accel: { value: 1.10, min: 0.6, max: 1.4, step: 0.01 }, // Calabrone
  m9_speed: { value: 1.03, min: 0.7, max: 1.3, step: 0.01 },
  m9_steer: { value: 1.02, min: 0.6, max: 1.4, step: 0.01 },
  m9_mass:  { value: 0.92, min: 0.5, max: 1.8, step: 0.01 },
  m10_accel: { value: 1.04, min: 0.6, max: 1.4, step: 0.01 }, // Spettro
  m10_speed: { value: 1.10, min: 0.7, max: 1.3, step: 0.01 },
  m10_steer: { value: 0.95, min: 0.6, max: 1.4, step: 0.01 },
  m10_mass:  { value: 0.98, min: 0.5, max: 1.8, step: 0.01 },
  m11_accel: { value: 0.86, min: 0.6, max: 1.4, step: 0.01 }, // Colosso T (camion)
  m11_speed: { value: 0.96, min: 0.7, max: 1.3, step: 0.01 },
  m11_steer: { value: 0.86, min: 0.6, max: 1.4, step: 0.01 },
  m11_mass:  { value: 1.45, min: 0.5, max: 1.8, step: 0.01 },
  m12_accel: { value: 1.12, min: 0.6, max: 1.4, step: 0.01 }, // Saetta V2 (moto)
  m12_speed: { value: 1.07, min: 0.7, max: 1.3, step: 0.01 },
  m12_steer: { value: 1.14, min: 0.6, max: 1.4, step: 0.01 },
  m12_mass:  { value: 0.72, min: 0.5, max: 1.8, step: 0.01 },

  // ---- Turbo
  boost_accel:        { value: 1650, min: 300, max: 4000, step: 50 },
  boost_max_speed:    { value: 1800, min: 800, max: 3000, step: 25 },
  boost_use:          { value: 33, min: 5, max: 100, step: 1 },    // unita' al secondo
  boost_start:        { value: 34, min: 0, max: 100, step: 1 },
  pad_big:            { value: 100, min: 10, max: 100, step: 5 },
  pad_small:          { value: 12, min: 1, max: 50, step: 1 },
  pad_big_respawn:    { value: 10, min: 1, max: 30, step: 0.5 },   // s
  pad_small_respawn:  { value: 4, min: 1, max: 20, step: 0.5 },    // s
  catchup_regen:      { value: 5, min: 0, max: 30, step: 0.5 },    // turbo/s regalato a chi e' sotto

  // ---- Pallone
  ball_radius:  { value: 52, min: 25, max: 110, step: 1 }, // G77 3.17: pallone piu' grande
  ball_gravity: { value: 1200, min: 300, max: 3000, step: 25 },
  ball_bounce:  { value: 0.42, min: 0.1, max: 0.95, step: 0.01 }, // rimbalzo sul prato
  wall_bounce:  { value: 0.55, min: 0.1, max: 1, step: 0.01 },    // rimbalzo sui vetri
  ball_drag:    { value: 0.12, min: 0, max: 1, step: 0.01 },      // 1/s
  ball_roll:    { value: 0.35, min: 0, max: 2, step: 0.01 },      // 1/s attrito a terra
  ball_max:     { value: 2900, min: 1000, max: 5000, step: 50 },

  // ---- Colpi
  hit_elastic:     { value: 0.35, min: 0, max: 1, step: 0.01 },
  hit_bonus:       { value: 230, min: 0, max: 800, step: 10 },   // spinta extra a ogni tocco
  hit_scale:       { value: 0.32, min: 0, max: 1, step: 0.01 },  // spinta extra per velocita' dell'auto
  hit_lift:        { value: 190, min: 0, max: 800, step: 10 },   // sollevamento nei tiri da terra
  power_threshold: { value: 1150, min: 400, max: 2500, step: 25 }, // impatto per il "colpo pieno"
  power_mult:      { value: 1.22, min: 1, max: 2, step: 0.01 },
  hitstop:         { value: 0.07, min: 0, max: 0.2, step: 0.01 },  // s di fermo immagine sul colpo pieno
  shake_power:     { value: 7, min: 0, max: 20, step: 0.5 },       // px di scossa
  shake_goal:      { value: 12, min: 0, max: 30, step: 0.5 },

  // ---- IA: Facile / Normale / Campione
  ai_react_easy:   { value: 0.45, min: 0.05, max: 1, step: 0.01 }, // s fra una decisione e l'altra
  ai_react_normal: { value: 0.24, min: 0.05, max: 1, step: 0.01 },
  ai_react_champ:  { value: 0.12, min: 0.05, max: 1, step: 0.01 },
  ai_err_easy:     { value: 150, min: 0, max: 400, step: 5 },      // errore di mira in unita'
  ai_err_normal:   { value: 70, min: 0, max: 400, step: 5 },
  ai_err_champ:    { value: 28, min: 0, max: 400, step: 5 },
  ai_speed_easy:   { value: 0.8, min: 0.5, max: 1.1, step: 0.01 },  // velocita' massima rispetto al giocatore
  ai_speed_normal: { value: 0.95, min: 0.5, max: 1.1, step: 0.01 },
  ai_speed_champ:  { value: 1.0, min: 0.5, max: 1.1, step: 0.01 },
  ai_boost_easy:   { value: 0.2, min: 0, max: 1, step: 0.05 },      // probabilita' di usare il turbo
  ai_boost_normal: { value: 0.6, min: 0, max: 1, step: 0.05 },
  ai_boost_champ:  { value: 0.9, min: 0, max: 1, step: 0.05 },
  ai_dodge_easy:   { value: 0, min: 0, max: 1, step: 0.05 },        // probabilita' di tentare il tuffo
  ai_dodge_normal: { value: 0.45, min: 0, max: 1, step: 0.05 },
  ai_dodge_champ:  { value: 0.85, min: 0, max: 1, step: 0.05 },
};
