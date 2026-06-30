/**
 * Dashboard sidebar renderer
 * Call: DashNav.render('key') on every dashboard page
 */
const DashNav = {
  SELLER:[
    {key:'overview',      icon:'📊',label:'Overview',       href:'/pages/seller/dashboard.html'},
    {key:'listings',      icon:'📦',label:'My Listings',    href:'/pages/seller/my-listings.html'},
    {key:'sell',          icon:'➕',label:'List New Item',   href:'/pages/seller/sell.html'},
    {key:'orders',        icon:'📋',label:'Sales Orders',   href:'/pages/seller/my-orders.html'},
    {key:'notifications', icon:'🔔',label:'Notifications',  href:'/pages/shared/notifications.html'},
    {key:'profile',       icon:'👤',label:'My Profile',     href:'/pages/shared/profile.html'},
  ],
  BUYER:[
    {key:'overview',      icon:'📊',label:'Overview',       href:'/pages/buyer/dashboard.html'},
    {key:'browse',        icon:'🛒',label:'Browse Items',   href:'/pages/shared/browse.html'},
    {key:'orders',        icon:'📋',label:'My Purchases',   href:'/pages/buyer/my-orders.html'},
    {key:'notifications', icon:'🔔',label:'Notifications',  href:'/pages/shared/notifications.html'},
    {key:'profile',       icon:'👤',label:'My Profile',     href:'/pages/shared/profile.html'},
  ],

  render(activeKey) {
    const profile = Auth.requireLogin();
    if (!profile) return null;

    const links  = (profile.role==='seller'||profile.role==='admin') ? this.SELLER : this.BUYER;
    const count  = DB.Notifications.getUnreadCount(profile.id);
    const inits  = profile.name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);

    const html = `
      <div class="sidebar-user">
        <div class="sidebar-avatar">${inits}</div>
        <div>
          <div class="sidebar-user-name">${App.esc(profile.name)}</div>
          <div class="sidebar-user-role">${profile.role.charAt(0).toUpperCase()+profile.role.slice(1)}</div>
        </div>
      </div>
      <nav class="sidebar-nav">
        ${links.map(l=>`
          <a href="${l.href}" class="sidebar-link ${activeKey===l.key?'active':''}">
            <span class="sidebar-icon">${l.icon}</span>
            <span>${l.label}</span>
            ${l.key==='notifications'&&count>0?`<span style="margin-left:auto;background:var(--danger);color:#fff;border-radius:10px;padding:2px 7px;font-size:11px;font-weight:700;">${count}</span>`:''}
          </a>`).join('')}
        <div style="margin-top:32px;padding-top:16px;border-top:1px solid rgba(255,255,255,0.1);">
          <a href="/pages/shared/browse.html" class="sidebar-link"><span class="sidebar-icon">🌐</span><span>Marketplace</span></a>
          <div class="sidebar-link" onclick="Auth.logout()" style="cursor:pointer;"><span class="sidebar-icon">🚪</span><span>Log Out</span></div>
        </div>
      </nav>`;

    const sidebar = document.getElementById('dashSidebar');
    if (sidebar) sidebar.innerHTML = html;
    return profile;
  },
};
window.DashNav = DashNav;
