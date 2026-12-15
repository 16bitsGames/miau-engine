export function setupAccountUI({api,current,onLogin,onLogout,onOpen}) {
  const $ = id=>document.getElementById(id);
  const dialog = $('account-dialog');
  const form = $('account-form');
  let register = false;

  function render() {
    const user = current();
    $('open-account').translate=!user;
    $('open-account').textContent = user?.name ?? 'Entrar';
    $('account-current').hidden = !user;
    form.hidden = Boolean(user);
    if (user) {
      $('account-identity').textContent = user.name+' · '+user.email;
      $('account-logout-message').textContent = '';
    } else {
      $('account-name-field').hidden = !register;
      $('account-name').required = register;
      $('account-name').minLength = register ? 2 : 0;
      $('account-password').autocomplete = register ? 'new-password' : 'current-password';
      $('account-submit').textContent = register ? 'Cadastrar' : 'Entrar';
      $('account-mode').textContent = register ? 'Já tenho conta' : 'Criar conta';
      $('account-message').textContent = '';
    }
  }
  $('open-account').onclick = ()=>{
    onOpen();
    register = false;
    render();
    dialog.showModal();
  };
  $('close-account').onclick = ()=>dialog.close();
  $('account-mode').onclick = ()=>{
    register = !register;
    render();
  };
  form.onsubmit = async event=>{
    event.preventDefault();
    const submit = $('account-submit');
    if (submit.disabled) return;
    submit.disabled = true;
    $('account-mode').disabled = true;
    $('account-message').textContent = 'Conectando…';
    try {
      const data = {email:$('account-email').value,password:$('account-password').value};
      if (register) data.name = $('account-name').value;
      const {account} = await api('account/'+(register?'register':'login'),data);
      await onLogin(account,register);
      form.reset();
      render();
      dialog.close();
    } catch (error) {
      $('account-message').textContent = error.message;
    } finally {
      submit.disabled = false;
      $('account-mode').disabled = false;
    }
  };
  $('account-logout').onclick = async ()=>{
    $('account-logout').disabled = true;
    try {
      await api('account/logout',{});
      onLogout();
      render();
      dialog.close();
    } catch (error) {
      $('account-logout-message').textContent = error.message;
    } finally {
      $('account-logout').disabled = false;
    }
  };
  return render;
}