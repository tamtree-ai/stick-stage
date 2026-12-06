/** Router for the series 007 number-lock kinds, kept out of `Figures.tsx` to hold it under ~300 lines. */
import React from "react";
import type { CalendarP, CityP, DoorsP, FactorP, FishingP, LatticeP, ModClockP, PadlockP, PrimesP, SudokuP } from "../paramsPrimes";
import type { DrawProps } from "./common";
import { Factor, Sudoku } from "./factor";
import { Lattice } from "./lattice";
import { ModClock, Padlock } from "./locks";
import { Calendar, Doors } from "./scenes";
import { City, Fishing } from "./sea";
import { PrimesFig } from "./sieve";

export const PrimeKind: React.FC<{ kind: string; props: Omit<DrawProps<unknown>, "p">; params: unknown; fs: number }> = ({ kind, props, params, fs }) => {
  const as = <P,>(): DrawProps<P> => ({ ...props, p: params as P });
  switch (kind) {
    case "modclock":
      return <ModClock {...as<ModClockP>()} fs={fs} />;
    case "factor":
      return <Factor {...as<FactorP>()} fs={fs} />;
    case "lattice":
      return <Lattice {...as<LatticeP>()} fs={fs} />;
    case "primes":
      return <PrimesFig {...as<PrimesP>()} fs={fs} />;
    case "padlock":
      return <Padlock {...as<PadlockP>()} />;
    case "sudoku":
      return <Sudoku {...as<SudokuP>()} />;
    case "calendar":
      return <Calendar {...as<CalendarP>()} />;
    case "fishing":
      return <Fishing {...as<FishingP>()} fs={fs} />;
    case "city":
      return <City {...as<CityP>()} fs={fs} />;
    case "doors":
      return <Doors {...as<DoorsP>()} fs={fs} />;
    default:
      return null;
  }
};
