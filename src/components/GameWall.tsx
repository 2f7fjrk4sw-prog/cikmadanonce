import React from 'react';
import { marketDiscoveryDatabase } from '../data/marketDiscoveryGames';

const PER_ROW = 5;
const OWN_PLACE = 17; // 7 sıranın ortancası, ortadaki kapak

const covers = marketDiscoveryDatabase.slice(0, PER_ROW * 7 - 1).map((game) => game.headerImage);
const tiles: (string | null)[] = [...covers.slice(0, OWN_PLACE), null, ...covers.slice(OWN_PLACE)];
const rows = Array.from({ length: Math.ceil(tiles.length / PER_ROW) }, (_, i) =>
  tiles.slice(i * PER_ROW, (i + 1) * PER_ROW)
);

/** Giriş ekranındaki oyun kapakları; yalnızca süs, ekran okuyucu atlar. */
export const GameWall: React.FC = () => (
  <div className="wall" aria-hidden="true">
    <div className="wall-rows">
      {rows.map((row, i) => (
        <div className="wall-row" key={i}>
          {row.map((src) =>
            src ? (
              <div className="wall-tile" key={src}>
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
            ) : (
              <div className="wall-tile own" key="own">
                Sizin oyununuz
              </div>
            )
          )}
        </div>
      ))}
    </div>
  </div>
);
