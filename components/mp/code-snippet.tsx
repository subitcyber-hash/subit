export function CodeSnippet() {
  return (
    <pre className="mp-code" aria-label="Code from this site: Lenis smooth scrolling connected to GSAP ScrollTrigger">
      <span className="c">{"// smooth scroll, driven by one loop"}</span>{"\n"}
      <span className="k">const</span> lenis = <span className="k">new</span> <span className="f">Lenis</span>({"{"} autoRaf: <span className="k">true</span> {"}"}){"\n"}
      lenis.<span className="f">on</span>(<span className="s">"scroll"</span>, ScrollTrigger.update){"\n\n"}
      <span className="c">{"// the reading bar at the top of the page"}</span>{"\n"}
      gsap.<span className="f">to</span>(<span className="s">".mp-progress"</span>, {"{"}{"\n"}
      {"  "}scaleX: <span className="k">1</span>,{"\n"}
      {"  "}ease: <span className="s">"none"</span>,{"\n"}
      {"  "}scrollTrigger: {"{"} scrub: <span className="k">true</span> {"}"},{"\n"}
      {"}"}){"\n\n"}
      <span className="c">{"// motion only if the visitor allows it"}</span>{"\n"}
      mm.<span className="f">add</span>(<span className="s">"(prefers-reduced-motion: no-preference)"</span>, () =&gt; {"{"} ... {"}"})
    </pre>
  )
}
