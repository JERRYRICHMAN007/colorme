/* HTML recreations of the journal's text pages (from the 2027 journal PDF), used in the preview viewer. */

const LINES = (n: number) => <div className="lines" style={{ minHeight: n * 27 }} />;

export function AboutMePage() {
  return (
    <div className="jp">
      <h4>ABOUT ME</h4>
      <div className="sub">this is my story</div>
      <div className="two">
        <div className="portrait-slot">Your portrait sketch goes here</div>
        <div className="box"><b>Name · Age · Home</b>{LINES(5)}</div>
      </div>
      <div className="box"><b>My vision for 2027</b>{LINES(3)}</div>
      <div className="two">
        <div className="box"><b>What I want to accomplish</b>{LINES(4)}</div>
        <div className="box"><b>My personal intentions</b>{LINES(4)}</div>
      </div>
      <div className="box grow"><b>My word for the year</b>{LINES(1)}</div>
    </div>
  );
}

export function SavingsCalendarPage() {
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const lead = 4; // Jan 1 2027 is a Friday (Mon-first grid)
  return (
    <div className="jp">
      <h4>JANUARY</h4>
      <div className="sub">monthly savings calendar · 2027</div>
      <p style={{ textAlign: "center", fontFamily: "var(--font-body)", fontSize: "0.85rem", margin: 0 }}>Mark each day you make a deposit and choose your own amount.</p>
      <div className="cal">
        {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((d) => <div key={d} className="h">{d}</div>)}
        {Array.from({ length: lead }, (_, i) => <div key={`e${i}`} className="e" />)}
        {days.map((d) => <div key={d}>{d}</div>)}
      </div>
      <div className="two">
        <div className="box"><b>Saved this month</b>{LINES(1)}</div>
        <div className="box"><b>Running total</b>{LINES(1)}</div>
      </div>
    </div>
  );
}

export function ReviewCategoryPage() {
  return (
    <div className="jp">
      <h4>FINANCIAL GOALS</h4>
      <div className="sub">2027 year-end review</div>
      <p style={{ textAlign: "center", fontFamily: "var(--font-body)", fontSize: "0.82rem", margin: 0 }}>Savings, investments, income and financial independence.</p>
      <div className="box"><b>My original goal: what did I plan to achieve?</b>{LINES(2)}</div>
      <div className="two">
        <div className="box"><b>What went right?</b>{LINES(3)}</div>
        <div className="box"><b>What went wrong?</b>{LINES(3)}</div>
      </div>
      <div className="box">
        <b>Achievement: my completion ______ %</b>
        <div className="track" style={{ marginTop: 10 }}><span style={{ width: "65%" }} /></div>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "var(--font-body)", fontSize: "0.72rem" }}><span>0%</span><span>100%</span></div>
      </div>
      <div className="two grow">
        <div className="box"><b>Lessons learned</b>{LINES(2)}</div>
        <div className="box"><b>What needs improvement?</b>{LINES(2)}</div>
      </div>
    </div>
  );
}

export function ReflectionPage() {
  const items = ["My biggest achievement of 2027", "My biggest disappointment", "My most valuable lesson", "What I am leaving behind in 2027", "What I am grateful for", "What I want to carry into 2028"];
  return (
    <div className="jp">
      <h4>MY 2027 REFLECTION</h4>
      <div className="sub">the wins, the lessons &amp; the growth</div>
      {items.map((t) => <div key={t} className="box"><b>{t}</b>{LINES(2)}</div>)}
    </div>
  );
}

export function LetterPage() {
  return (
    <div className="jp">
      <h4>A LETTER TO MY 2027 SELF</h4>
      <div className="sub">a note to the person I was, from the person I have become</div>
      <div className="box grow" style={{ display: "flex", flexDirection: "column" }}>
        <span style={{ fontFamily: "var(--font-script)", fontSize: "1.6rem" }}>Dear 2027 Me,</span>
        <div className="lines grow" style={{ minHeight: 300 }} />
        <span style={{ fontFamily: "var(--font-script)", fontSize: "1.4rem", textAlign: "right" }}>With love,</span>
      </div>
    </div>
  );
}

export function MemoriesPage() {
  const items = ["A moment that made me smile", "A person I am grateful for", "A place I will remember", "A moment I felt proud", "A new experience", "A memory I never want to forget"];
  return (
    <div className="jp">
      <h4>MY FAVOURITE MOMENTS</h4>
      <div className="sub">memories I want to keep close</div>
      <div className="two grow">
        {items.map((t) => (
          <div key={t} className="box" style={{ display: "flex", flexDirection: "column" }}>
            <b>{t}</b>
            <div style={{ flex: 1, minHeight: 70, border: "1.5px dashed #aaa", borderRadius: 8, marginTop: 8, display: "grid", placeItems: "center", fontFamily: "var(--font-body)", fontSize: "0.72rem", color: "#888" }}>photo · drawing · note</div>
          </div>
        ))}
      </div>
    </div>
  );
}
