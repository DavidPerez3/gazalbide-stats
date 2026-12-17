import { BET_OPTIONS } from "../slotTypes";
import { formatBeers } from "../formatBeers";

export default function LeGazalControlPanel({
  bet,
  setBet,
  balance = 0,
  isSpinning,
  actionLoading = false,
  onOpenRules,
  onSpin,
  onCashout,
  result,
  bonusState,
  reduceMotion,
  onToggleMotion,
}) {
  const hasFreeSpin = bonusState.remaining > 0;
  const lockBet = isSpinning || actionLoading || hasFreeSpin;
  const lastPrize = formatBeers(result?.payout ?? result?.amountWon);
  const payout = Number(result?.payout ?? result?.amountWon ?? 0);
  const spent = result?.bet_spent;
  const net = spent == null ? null : Math.round((payout - Number(spent)) * 100) / 100;
  const collections = result?.visual_result?.chainCount ?? result?.chainCount;

  const spinLabel = hasFreeSpin ? "Gratis" : "Girar";
  const canSpin = hasFreeSpin || Number(balance) >= Number(bet);

  return (
    <section className="le-gazal-console">
      <div className="le-gazal-console__status" aria-label="Estado de la partida">
        <span className="le-gazal-console__status-pill">
          <span className="le-gazal-console__label">Saldo</span>
          <strong className="le-gazal-console__status-value">{formatBeers(balance)} 🍺</strong>
        </span>
        <span className="le-gazal-console__status-pill">
          {hasFreeSpin
            ? `BONUS · ${bonusState.remaining} tiradas restantes · premios x${bonusState.multiplier}`
            : `Premio ${lastPrize} 🍺`}
        </span>
      </div>

      {result && !isSpinning && net !== null && <section className="le-gazal-last-result" aria-label="Última tirada" aria-live="polite">
        <h3>Última tirada {collections != null && <small> · {collections} recogidas</small>}</h3>
        <dl><div><dt>Coste</dt><dd>{formatBeers(spent)} 🍺</dd></div><div><dt>Premio</dt><dd>{lastPrize} 🍺</dd></div><div><dt>Balance neto</dt><dd>{net > 0 ? "+" : ""}{formatBeers(net)} 🍺</dd></div></dl>
      </section>}
      <div className="le-gazal-console__primary">
        <div className="le-gazal-console__plate le-gazal-console__plate--selector">
          <div className="le-gazal-console__label">Apuesta</div>
          <div className="le-gazal-console__bets" role="group" aria-label="Apuesta Le Gazal">
            {BET_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                className={`le-gazal-console__bet ${option === bet ? "le-gazal-console__bet--active" : ""}`}
                onClick={() => setBet(option)}
                disabled={lockBet || option > Number(balance)}
                aria-label={`Apostar ${option} cervezas`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="le-gazal-console__spin"
          onClick={() => onSpin()}
          disabled={isSpinning || actionLoading || !canSpin}
          aria-label="Girar Le Gazal"
        >
          <span className="le-gazal-console__spin-ring" />
          <span className="le-gazal-console__spin-core">
            <span className="le-gazal-console__spin-arrow">{"\u21bb"}</span>
            <span className="le-gazal-console__spin-text">
              {isSpinning || actionLoading ? "..." : spinLabel}
            </span>
          </span>
        </button>
      </div>

      <div className="le-gazal-console__secondary">
        <button type="button" className="le-gazal-console__bet" onClick={onOpenRules}
          disabled={isSpinning || actionLoading}>Cómo jugar</button>
        {onToggleMotion && <button type="button" className="le-gazal-console__bet" aria-pressed={reduceMotion} disabled={isSpinning || actionLoading} onClick={onToggleMotion}>Animación {reduceMotion ? "reducida" : "normal"}</button>}
        {onCashout ? (
          <button
            type="button"
            className="le-gazal-console__bet"
            onClick={onCashout}
            disabled={isSpinning || actionLoading}
            title="Fantasy recibe cervezas enteras: los decimales restantes no se transfieren."
            aria-label={`Retirarse y ahorrar ${formatBeers(Math.floor(Number(balance)))} cervezas enteras`}
            style={{ minWidth: "auto", paddingInline: "12px" }}
          >
            Guardar {formatBeers(Math.floor(Number(balance)))} 🍺
          </button>
        ) : null}
      </div>
    </section>
  );
}
