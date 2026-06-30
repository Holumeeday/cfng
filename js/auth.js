const Auth = {
  login(email,pass)                              { return DB.Auth.login(email,pass); },
  register({name,email,password,role,phone})     { return DB.Auth.register({name,email,password,role:role||'buyer',phone:phone||''}); },
  logout()                                       { DB.Auth.logout(); },
  getUser()                                      { return DB.Auth.getSession(); },
  getCurrentProfile() { const s=DB.Auth.getSession(); if(!s)return null; return DB.Users.getById(s.id)||s; },
  isLoggedIn() { return DB.Auth.isLoggedIn(); },
  isAdmin()    { return DB.Auth.isAdmin(); },
  isSeller()   { return DB.Auth.isSeller(); },
  userId()     { return DB.Auth.userId(); },
  updatePassword(uid,np) { return DB.Auth.updatePassword(uid,np); },
  requireLogin(r='/pages/auth/login.html') { if(!this.isLoggedIn()){window.location.href=r;return null;} return this.getCurrentProfile(); },
  requireAdmin()  { if(!this.isAdmin()){window.location.href='/index.html';return null;} return this.getCurrentProfile(); },
};
window.Auth=Auth;
