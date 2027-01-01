// Real, clickable version of the MiraCardiac hero
const CSS = `
.mc{background:linear-gradient(120deg,#01224d 45%,#0a4a8c);color:#fff;font-family:system-ui,sans-serif;width:100%}
.mc *{box-sizing:border-box}.mc a{color:inherit;text-decoration:none}
.mc-in{max-width:1180px;margin:auto;padding:0 clamp(14px,4vw,32px)}
.mc-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding-top:calc(14px + env(safe-area-inset-top))}
.mc-logo{background:#fff;border-radius:99px;padding:8px 18px}.mc-logo img{height:34px;display:block}
.mc-menu{display:flex;align-items:center;gap:clamp(14px,3vw,36px);font-weight:600;order:3;width:100%;justify-content:center}
.mc-menu details{position:relative;background:none;border:0;padding:0;margin:0}.mc-menu summary{cursor:pointer;list-style:none}
.mc-drop{position:absolute;top:30px;left:50%;transform:translateX(-50%);background:#fff;color:#01224d;border-radius:14px;padding:8px;min-width:180px;z-index:60;box-shadow:0 10px 30px #0006}
.mc-drop a{display:block;padding:10px 12px}
.mc-btn{display:inline-block;border:2px solid #22e0bc;border-radius:99px;padding:11px 20px;font-weight:700}
.mc-fill{background:#22e0bc;color:#01224d!important}
.mc-body{display:grid;grid-template-columns:1fr;gap:20px;padding-top:28px;align-items:end}
.mc h2{font-size:clamp(38px,6vw,68px);line-height:1.05;margin:0 0 12px;color:#fff}.mc h2 span{color:#22e0bc}
.mc p{font-size:clamp(15px,2vw,20px);margin:0 0 18px}
.mc-cta{display:inline-flex;gap:14px;align-items:center;background:linear-gradient(90deg,#0a84e0,#22e0bc);border-radius:99px;padding:14px 24px;font-weight:700}
.mc-list{display:grid;grid-template-columns:1fr 1fr;gap:8px;max-width:440px;margin:10px 0 20px}
.mc-row{display:flex;flex-wrap:wrap;gap:10px;padding-bottom:24px}
.mc-pic{width:100%;max-width:460px;justify-self:center;display:block;-webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 92%,transparent);mask-image:linear-gradient(90deg,transparent,#000 12%,#000 92%,transparent)}
.mc-foot{background:#f7f7fd;color:#01224d;padding:18px 0;font-weight:600}
.mc-foot .mc-in{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between}
.mc-info{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;padding-top:18px;padding-bottom:18px}
.brand{display:none!important}
@media(min-width:800px){.mc-menu{order:0;width:auto}.mc-body{grid-template-columns:1.15fr 1fr}}
@media(min-width:900px){.w{max-width:1180px!important;padding:0 32px!important}.grid{grid-template-columns:repeat(6,1fr)!important}.docs{grid-template-columns:repeat(4,1fr)!important}}
`;
const link = (t, u, c = '') => `<a class="${c}" href="${u}">${t}</a>`;
export function renderHero(target) {
  const box = document.createElement('section');
  box.className = 'mc';
  box.innerHTML = `<style>${CSS}</style>
<div class="mc-in">
 <div class="mc-top">
  <a class="mc-logo" href="home.html"><img src="logo-full.png" alt="MiraCardiac"></a>
  <div class="mc-menu">${link('🏠 Home', 'home.html')}
   <details><summary>Services ▾</summary><div class="mc-drop">
   ${link('Doctors', 'doctors.html')}${link('Appointments', 'appointments.html')}${link('Pharmacy', 'pharmacy-search.html')}${link('Counseling', 'counseling.html')}${link('Emergency', 'emergency.html')}
   </div></details>
   ${link('About', '#mc-about')}${link('Contact', 'customer-care.html')}</div>
  ${link('Get Started →', 'Register.html', 'mc-btn mc-fill')}
 </div>
 <div class="mc-body">
  <div>
   <h2>Save Time.<br><span>Save Stress.</span></h2>
   <p>Consult a specialist doctor online, from anywhere.</p>
   ${link('Get expert advice from a specialist →', 'doctors.html', 'mc-cta')}
   <p style="margin-top:22px"><b>Need a specialist?</b></p>
   <div class="mc-list">${['Fever', 'Dental pain', 'Headache', 'Eye problems', 'Body pain', 'Skin problems', 'Cough & cold', 'And more…'].map(s => link('✅ ' + s, 'doctors.html')).join('')}</div>
   <div class="mc-row">${link('🩺 Talk to a Specialist', 'doctors.html', 'mc-btn mc-fill')}${link('Learn More ›', '#mc-about', 'mc-btn')}${link('🐷 Save Money', '#mc-save', 'mc-btn')}</div>
  </div>
  <img class="mc-pic" src="images/hero-doctor.jpg" alt="MiraCardiac doctor">
 </div>
</div>
<div class="mc-foot"><div class="mc-in"><span>🛡️ Trusted Healthcare</span><span>⚡ Fast &amp; Reliable Service</span><span>💚 Better Health for a Healthier You</span><span><i>Your Health, Our Priority</i></span></div></div>
<div class="mc-in mc-info">
 <div id="mc-about"><b>About MiraCardiac</b><p>Consult doctors, book appointments and find medicines online.</p></div>
 <div id="mc-save"><b>Save money</b><p>Consulting online can cut your transport costs and waiting time.</p></div>
</div>`;
  target.prepend(box);
}
