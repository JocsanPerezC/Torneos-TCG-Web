import { describe, expect, it } from 'vitest';
import {
  changeCasts,
  changeCommanderDamage,
  changeLife,
  changePoison,
  freshCounter,
  highestCommanderDamage,
  outReason,
  renameSeat,
  restoreCounter,
  setPartner,
  toggleHolder,
} from '@/domain/lifeCounter';

describe('lifeCounter', () => {
  it('empieza cada asiento con la vida inicial y sin contadores', () => {
    const state = freshCounter(4, 40);
    expect(state.seats).toHaveLength(4);
    expect(state.seats[0]).toEqual({
      life: 40,
      poison: 0,
      partner: false,
      casts: [0, 0],
      damage: [
        [0, 0],
        [0, 0],
        [0, 0],
        [0, 0],
      ],
    });
  });

  it('el daño de comandante también resta vida y elimina al llegar a 21', () => {
    let state = freshCounter(4, 40);
    state = changeCommanderDamage(state, 0, 2, 0, 15);
    expect(state.seats[0].damage[2]).toEqual([15, 0]);
    expect(state.seats[0].life).toBe(25);
    expect(outReason(state.seats[0])).toBeUndefined();
    state = changeCommanderDamage(state, 0, 2, 0, 6);
    expect(state.seats[0].life).toBe(19);
    expect(outReason(state.seats[0])).toBe('commander');
    expect(highestCommanderDamage(state.seats[0])).toBe(21);
  });

  it('corregir el daño devuelve la vida y nunca baja de 0', () => {
    let state = changeCommanderDamage(freshCounter(2, 40), 1, 0, 0, 3);
    state = changeCommanderDamage(state, 1, 0, 0, -5);
    expect(state.seats[1].damage[0]).toEqual([0, 0]);
    expect(state.seats[1].life).toBe(40);
  });

  it('separa el daño de cada comandante y no acepta daño propio', () => {
    let state = setPartner(freshCounter(3, 40), 1, true);
    state = changeCommanderDamage(state, 0, 1, 1, 4);
    expect(state.seats[0].damage[1]).toEqual([0, 4]);
    expect(changeCommanderDamage(state, 0, 0, 0, 5)).toBe(state);
  });

  it('elimina por vida o por 10 de veneno', () => {
    let state = changeLife(freshCounter(2, 20), 0, -20);
    expect(outReason(state.seats[0])).toBe('life');
    state = changePoison(freshCounter(2, 20), 1, 10);
    expect(outReason(state.seats[1])).toBe('poison');
    expect(changePoison(state, 1, -20).seats[1].poison).toBe(0);
  });

  it('cuenta los lanzamientos de cada comandante para el impuesto', () => {
    let state = changeCasts(freshCounter(2, 40), 0, 0, 2);
    state = changeCasts(state, 0, 1, 1);
    expect(state.seats[0].casts).toEqual([2, 1]);
    expect(changeCasts(state, 0, 0, -5).seats[0].casts).toEqual([0, 1]);
  });

  it('el monarca y la iniciativa los tiene un solo asiento', () => {
    let state = toggleHolder(freshCounter(4, 40), 'monarch', 1);
    expect(state.monarch).toBe(1);
    state = toggleHolder(state, 'monarch', 3);
    expect(state.monarch).toBe(3);
    state = toggleHolder(state, 'monarch', 3);
    expect(state.monarch).toBeUndefined();
    expect(toggleHolder(state, 'initiative', 0).initiative).toBe(0);
  });

  it('nombra los asientos, limpia el nombre y lo conserva al reiniciar', () => {
    let state = renameSeat(freshCounter(3, 40), 1, '  Ana  ');
    expect(state.seats[1].name).toBe('Ana');
    expect(renameSeat(state, 1, 'Un nombre larguísimo de verdad').seats[1].name).toHaveLength(20);
    state = renameSeat(state, 1, '   ');
    expect(state.seats[1].name).toBeUndefined();
    const restarted = freshCounter(2, 40, ['Ana', undefined, 'Carla']);
    expect(restarted.seats.map((seat) => seat.name)).toEqual(['Ana', undefined]);
    const saved = renameSeat(freshCounter(2, 40), 0, 'Bruno');
    expect(restoreCounter(JSON.parse(JSON.stringify(saved)))?.seats[0].name).toBe('Bruno');
  });

  it('lee partidas guardadas, incluido el formato anterior', () => {
    const old = restoreCounter({ players: 3, startingLife: 40, lives: [40, 12, 0] });
    expect(old?.seats.map((seat) => seat.life)).toEqual([40, 12, 0]);
    const saved = changePoison(toggleHolder(freshCounter(2, 30), 'initiative', 1), 0, 3);
    expect(restoreCounter(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
    expect(restoreCounter({ players: 7, startingLife: 40, lives: [] })).toBeUndefined();
    expect(restoreCounter({ players: 2, startingLife: 40, lives: [40] })).toBeUndefined();
    expect(restoreCounter(null)).toBeUndefined();
  });
});
