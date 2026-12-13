/** Router for the series 007 number-lock kinds, kept out of `Figures.tsx` to hold it under ~300 lines. */
import React from "react";
import type { CalendarP, CityP, DoorsP, FactorP, FishingP, LatticeP, ModClockP, PadlockP, PrimesP, SudokuP } from "../paramsPrimes";
import type { DrawProps } from "./common";
import type { CryostatP, DocP, EnvelopesP, MailP } from "../paramsObjects";
import { Doc } from "./doc";
import { Factor, Sudoku } from "./factor";
import { Cryostat, Envelopes, Mail } from "./objects";
import { Lattice } from "./lattice";
import { ModClock, Padlock } from "./locks";
import { Calendar, Doors } from "./scenes";
import { City, Fishing } from "./sea";
import { PrimesFig } from "./sieve";
import type { AirburstP, TaigaP } from "../paramsTunguska";
import { Airburst, Taiga } from "./tunguska";
import type { HeadlineP, LakeP } from "../paramsNyos";
import { Headline } from "./headline";
import { Lake } from "./nyos";
import type { PlayaP } from "../paramsStones";
import { Playa } from "./stones";
import type { GlacierP } from "../paramsGlacier";
import { Glacier } from "./glacier";
import type { CausewayP } from "../paramsCauseway";
import type { PulsarP } from "../paramsPulsar";
import { Causeway } from "./causeway";
import { Pulsar } from "./pulsar";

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
    case "doc":
      return <Doc {...as<DocP>()} />;
    case "mail":
      return <Mail {...as<MailP>()} fs={fs} />;
    case "cryostat":
      return <Cryostat {...as<CryostatP>()} fs={fs} />;
    case "envelopes":
      return <Envelopes {...as<EnvelopesP>()} fs={fs} />;
    case "taiga":
      return <Taiga {...as<TaigaP>()} />;
    case "airburst":
      return <Airburst {...as<AirburstP>()} fs={fs} />;
    case "lake":
      return <Lake {...as<LakeP>()} fs={fs} />;
    case "headline":
      return <Headline {...as<HeadlineP>()} />;
    case "playa":
      return <Playa {...as<PlayaP>()} />;
    case "glacier":
      return <Glacier {...as<GlacierP>()} />;
    case "causeway":
      return <Causeway {...as<CausewayP>()} />;
    case "pulsar":
      return <Pulsar {...as<PulsarP>()} />;
    default:
      return null;
  }
};
