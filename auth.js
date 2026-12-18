import * as F from './firebase.js';
const cfg = window.PAUSA_FIREBASE;
const $ = s => document.querySelector(s);
if (cfg) {
  const app = F.initializeApp(cfg);
  const auth = F.getAuth(app);
  auth.languageCode = 'pt-BR';
  let db;
  try { db = F.initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
  catch (e) { db = F.initializeFirestore(app, { ignoreUndefinedProperties: true }); }
  const A = window.App, gate = $('#login');
  let modo = 'entrar', parar = null;
  const ERROS = {
    'auth/invalid-credential': 'E-mail ou senha incorretos.', 'auth/wrong-password': 'E-mail ou senha incorretos.', 'auth/user-not-found': 'Não existe conta com esse e-mail.',
    'auth/email-already-in-use': 'Já existe uma conta com esse e-mail. Toque em "Já tenho conta" para entrar.', 'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
    'auth/invalid-email': 'Esse e-mail não parece válido.', 'auth/missing-password': 'Digite a senha.', 'auth/network-request-failed': 'Sem internet. Para entrar pela primeira vez, conecte-se.',
    'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos e tente de novo.'
  };
  const msg = (t, ok) => { const m = $('#lgMsg'); m.textContent = t || ''; m.style.color = ok ? 'var(--green)' : 'var(--red)'; };
  function setModo(m) {
    modo = m; msg('');
    $('#lgSenhaBox').hidden = m === 'esqueci'; $('#lgSenha2Box').hidden = m !== 'criar';
    $('#lgBtn').textContent = m === 'entrar' ? 'Entrar' : m === 'criar' ? 'Criar conta' : 'Enviar link para trocar a senha';
    $('#lgSub').textContent = m === 'entrar' ? 'Entre para ver seus gastos em qualquer aparelho.' : m === 'criar' ? 'Crie sua conta. Você só precisa fazer isso uma vez.' : 'Digite seu e-mail e enviaremos um link para criar uma senha nova.';
    $('#lgTroca').textContent = m === 'entrar' ? 'Ainda não tenho conta' : 'Já tenho conta';
    $('#lgEsq').hidden = m !== 'entrar';
    $('#lgSenha').autocomplete = m === 'criar' ? 'new-password' : 'current-password';
  }
  $('#lgTroca').onclick = () => setModo(modo === 'entrar' ? 'criar' : 'entrar');
  $('#lgEsq').onclick = () => setModo('esqueci');
  $('#lgForm').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('#lgEmail').value.trim(), senha = $('#lgSenha').value, b = $('#lgBtn');
    if (!email) return msg('Digite seu e-mail.');
    if (modo === 'criar' && senha !== $('#lgSenha2').value) return msg('As senhas não são iguais.');
    b.disabled = true; msg('Aguarde…', true);
    try {
      if (modo === 'entrar') await F.signInWithEmailAndPassword(auth, email, senha);
      else if (modo === 'criar') await F.createUserWithEmailAndPassword(auth, email, senha);
      else { await F.sendPasswordResetEmail(auth, email); setModo('entrar'); msg('Se existir uma conta com esse e-mail, o link chegou. Veja também o spam.', true); }
    } catch (err) { msg(ERROS[err.code] || 'Não foi possível continuar. Tente de novo.'); }
    b.disabled = false;
  });
  $('#sairBtn').onclick = async () => { await F.signOut(auth); };

  function migrar(uid, nuvem) {
    if (localStorage.getItem('pausa-legado-recusado-' + uid)) return;
    const leg = A.legado(), novos = Object.values(leg).filter(x => x && x.id && x.t && !nuvem[x.id]);
    if (!novos.length) return;
    A.abrir(`<h2>Levar seus registros para a conta?</h2><p>Encontramos ${novos.length} registros salvos neste celular antes do login. Quer guardá-los na sua conta?</p><div class="acts"><button class="pri" id="mgSim">Sim, levar para a conta</button><button id="mgNao">Agora não</button></div>`, () => {
      $('#mgSim').onclick = async () => {
        $('#mgSim').disabled = true;
        try {
          for (let i = 0; i < novos.length; i += 400) {
            const bt = F.writeBatch(db);
            novos.slice(i, i + 400).forEach(x => bt.set(F.doc(db, 'users', uid, 'itens', x.id), x));
            await bt.commit();
          }
          A.limparLegado(); A.fechar(); A.toast(novos.length + ' registros guardados na sua conta');
        } catch (e) { A.fechar(); A.toast('Não foi possível enviar agora. Tente com internet.'); $('#mgSim') && ($('#mgSim').disabled = false); }
      };
      $('#mgNao').onclick = () => { localStorage.setItem('pausa-legado-recusado-' + uid, '1'); A.fechar(); };
    });
  }

  F.onAuthStateChanged(auth, user => {
    if (parar) { parar(); parar = null; }
    window.Nuvem = null;
    window.PAUSA_PRONTO = false;
    if (!user) { A.sair(); setModo('entrar'); gate.hidden = false; return; }
    gate.hidden = true; $('#lgSenha').value = ''; $('#lgSenha2').value = '';
    const uid = user.uid, col = F.collection(db, 'users', uid, 'itens');
    A.entrar(uid, user.email || '');
    window.Nuvem = {
      set: it => F.setDoc(F.doc(col, it.id), it).catch(() => A.setSync('Erro ao salvar. Verifique a conexão.')),
      del: id => F.deleteDoc(F.doc(col, id)).catch(() => {})
    };
    let checou = false;
    parar = F.onSnapshot(col, { includeMetadataChanges: true }, snap => {
      const o = {}; snap.forEach(d => { o[d.id] = d.data(); });
      A.dados(o);
      A.setSync((snap.metadata.hasPendingWrites || snap.metadata.fromCache ? 'Sem conexão: será enviado depois · ' : 'Salvo na conta · ') + (user.email || ''));
      if (!checou && !snap.metadata.fromCache) { checou = true; window.PAUSA_PRONTO = true; A.dados(o); migrar(uid, o); }
    }, () => A.setSync('Não foi possível ler seus dados agora'));
  });
}
