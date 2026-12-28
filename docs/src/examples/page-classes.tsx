import { Steps } from '@filipgutica/react-ui/site'

export default function PageClasses() {
  return (
    <>
      <div>
        <p className="fg-site-meta">Facts</p>
        <dl className="fg-site-facts">
          <div><dt>Runs on</dt><dd>macOS and Linux</dd></div>
          <div><dt>Licence</dt><dd>MIT</dd></div>
        </dl>
      </div>
      <dl className="fg-site-legend">
        <div><dt>clean</dt><dd>No changes to lose.</dd></div>
        <div><dt>merged</dt><dd>Its branch is in main.</dd></div>
      </dl>
      <dl className="fg-site-definitions">
        <dt>Scope</dt>
        <dd>It reads one repository. <code>--all</code> reads every one.</dd>
      </dl>
      <Steps>
        <li>
          <h3>Remove what is merged</h3>
          <p className="fg-site-steps__result">The branch stays.<span className="fg-site-sr-only"> Only its worktree is gone.</span></p>
        </li>
      </Steps>
    </>
  )
}
