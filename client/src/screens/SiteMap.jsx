import Shell from './Shell.jsx';
import { SITES, QUESTIONS } from '../constants.js';

// Select the oral site (1 of 10) and answer 3 yes/no questions
export default function SiteMap({ visit, onChange, onNext }) {
  const ready = visit.site && visit.answers.every((a) => a !== null);
  const answer = (i, v) => onChange({ answers: visit.answers.map((a, j) => (j === i ? v : a)) });

  return (
    <Shell title="Select site and answer" step={3}>
      <div><span className="badge text-bg-secondary">Chart #{visit.chart}</span></div>
      <div className="card shadow-sm">
        <div className="card-body">
          <h2 className="h6">Oral site (pick one)</h2>
          <div className="row g-2">
            {SITES.map((s) => (
              <div className="col-6" key={s}>
                <button className={`btn w-100 ${visit.site === s ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => onChange({ site: s })}>{s}</button>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card shadow-sm">
        <div className="card-header bg-white fw-semibold">Quick questions</div>
        <ul className="list-group list-group-flush">
          {QUESTIONS.map((q, i) => (
            <li className="list-group-item d-flex justify-content-between align-items-center" key={q}>
              <span>{i + 1}. {q}</span>
              <div className="btn-group btn-group-sm">
                <button className={`btn ${visit.answers[i] === true ? 'btn-success' : 'btn-outline-success'}`} onClick={() => answer(i, true)}>Yes</button>
                <button className={`btn ${visit.answers[i] === false ? 'btn-danger' : 'btn-outline-danger'}`} onClick={() => answer(i, false)}>No</button>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <button className="btn btn-success btn-lg mt-auto" disabled={!ready} onClick={onNext}>Open camera</button>
    </Shell>
  );
}
