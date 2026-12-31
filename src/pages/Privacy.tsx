import { Link } from 'react-router-dom'

export default function Privacy() {
  return <>
    <header className="bar"><Link to="/" className="brand" style={{ padding: '.9rem 0' }}><img src="/favicon.svg" alt="" width="26" height="26" />FF Value</Link></header>
    <main className="document">
      <div><h1>Privacy</h1><p className="muted">Last updated December 31, 2026</p></div>
      <p className="lede">FF Value is a personal project. It keeps what you enter so it can do the math, and it doesn’t sell your data, show ads or use tracking tools.</p>
      <section className="prose"><h2>What’s stored</h2><ul>
        <li><strong>Your sign-in:</strong> your email address and a scrambled (hashed) version of your password.</li>
        <li><strong>What you enter:</strong> your name, handle, home airport, airline programs and status, which airline cards you hold, flights, spending totals, benefits and redemptions. FF Value never asks for card or frequent flyer numbers.</li>
        <li><strong>Technical records:</strong> the services that run the site record details such as your IP address and browser type, for security and to keep it working.</li>
      </ul></section>
      <section className="prose"><h2>Who can see it</h2><ul>
        <li><strong>Other members:</strong> nothing, unless you turn on “Share my totals” in your profile. Signed-in members can then see your name, handle, home airport, main program and status, and your yearly totals for spending, points, benefits and fees. Your benefits also count toward the community averages. They can’t see your email, individual flights or purchases. You can turn sharing off at any time.</li>
        <li><strong>The person who runs FF Value:</strong> can access the database to maintain it.</li>
        <li><strong>Service providers:</strong> <a href="https://supabase.com/privacy">Supabase</a> stores the data and handles sign-in, and <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a> delivers the site.</li>
      </ul></section>
      <section className="prose"><h2>Cookies</h2><p>FF Value doesn’t use advertising or analytics cookies. It saves your sign-in in your browser’s storage so you stay signed in, and clears it when you sign out.</p></section>
      <section className="prose"><h2>Deleting your data</h2><p>You can delete single entries on the Activity page. To delete everything, open your profile and choose “Delete my account”. That removes your account and activity from the live database immediately. Providers’ backups and logs may keep traces for a limited time.</p></section>
      <section className="prose"><h2>Questions</h2><p>Open an issue <a href="https://github.com/pkshultz/ffvalue/issues">on GitHub</a>. Issues are public, so leave out personal details.</p></section>
    </main>
  </>
}
