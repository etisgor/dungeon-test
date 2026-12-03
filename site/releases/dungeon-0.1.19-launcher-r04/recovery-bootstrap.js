const root=new URL('../../',location.href);
const panel=document.createElement('section');panel.setAttribute('role','alert');
panel.style.cssText='position:fixed;z-index:10000;inset:12px;display:grid;place-content:center;gap:14px;padding:24px;background:#111714;color:#f1ead8;font:600 16px system-ui;text-align:center;border:2px solid #c69c54;border-radius:12px';
const text=document.createElement('p');const link=document.createElement('a');link.href=root.href+'?launchFailed=dungeon-0.1.19-launcher-r04';link.textContent='Return to release library';link.style.color='#e5c991';panel.append(text,link);
try{const adapter=await import('../../recovery-adapter.js');await adapter.launchLegacyRecovery()}catch(error){text.textContent=(error instanceof Error?error.message:'Dungeon recovery could not start safely.')+' Saved progress was left untouched.';document.body.append(panel)}
