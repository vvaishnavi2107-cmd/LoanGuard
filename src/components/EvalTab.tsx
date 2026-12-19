import { useMemo } from 'react';
import { Cpu, Link2Off, SlidersHorizontal } from 'lucide-react';
import type { Translation } from '../data/i18n';
import { runHoldoutEvaluation } from '../engine/holdoutEval';

interface EvalTabProps {
  t: Translation;
}

export function EvalTab({ t }: EvalTabProps) {
  const evalData = useMemo(() => runHoldoutEvaluation(), []);
  const layerIcons = [SlidersHorizontal, Link2Off, Cpu];

  return (
    <div id="panel-eval" role="tabpanel" aria-labelledby="tab-eval">
      <section className="card">
        <h2>{t.eval.title}</h2>
        <p style={{ margin: '8px 0 0', color: 'var(--muted)', fontSize: 13 }}>{t.eval.intro}</p>

        <div className="layer-grid">
          {t.eval.layers.map((layer, idx) => {
            const Icon = layerIcons[idx] ?? Cpu;
            return (
              <div key={layer.step} className="card-inner">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <span className="badge neutral">
                    <Icon size={12} aria-hidden="true" />
                    <span>{layer.step}</span>
                  </span>
                  <span className="meta-line">{layer.weight}</span>
                </div>
                <h3 style={{ marginBottom: 6 }}>{layer.title}</h3>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)', lineHeight: 1.6 }}>
                  {layer.desc}
                </p>
              </div>
            );
          })}
        </div>

        <div className="card-inner" style={{ marginTop: 14 }}>
          <h3 style={{ fontSize: '1rem', marginBottom: 6 }}>{t.eval.combineTitle}</h3>
          <p style={{ margin: 0, fontSize: 12.5, color: 'var(--fg)', lineHeight: 1.6 }}>
            {t.eval.combineBody}
          </p>
        </div>
      </section>

      <section className="card">
        <h2>{t.eval.tableTitle}</h2>
        <p style={{ margin: '8px 0 14px', color: 'var(--muted)', fontSize: 12.5 }}>
          {t.eval.tableSub}
        </p>

        <div className="table-wrap">
          <table className="eval-table">
            <thead>
              <tr>
                <th>{t.eval.cols.language}</th>
                <th>{t.eval.cols.samples}</th>
                <th>{t.eval.cols.accuracy}</th>
                <th>{t.eval.cols.recall}</th>
                <th>{t.eval.cols.fpr}</th>
              </tr>
            </thead>
            <tbody>
              {evalData.rows.map((row) => (
                <tr key={row.lang}>
                  <td>{row.lang === 'overall' ? t.eval.overallRow : t.eval.langNames[row.lang]}</td>
                  <td>
                    {row.total} ({row.scamCount} scam / {row.legitCount} legit)
                  </td>
                  <td>{row.accuracy}%</td>
                  <td>{row.recall}%</td>
                  <td>{row.fpr}%</td>
                </tr>
              ))}
              <tr className="overall-row">
                <td>{t.eval.overallRow}</td>
                <td>
                  {evalData.overall.total} ({evalData.overall.scamCount} scam /{' '}
                  {evalData.overall.legitCount} legit)
                </td>
                <td>{evalData.overall.accuracy}%</td>
                <td>{evalData.overall.recall}%</td>
                <td>{evalData.overall.fpr}%</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="status-note warn" style={{ marginTop: 14 }}>
          <strong style={{ display: 'block', marginBottom: 4 }}>{t.eval.caveatTitle}</strong>
          <span>{t.eval.caveatBody}</span>
        </div>
      </section>
    </div>
  );
}
