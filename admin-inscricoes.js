(() => {
const $=id=>document.getElementById(id);
const URL="https://shqmjdqggegkbuftkadv.supabase.co";
const KEY="sb_publishable_K8ZvHA6EFDq06-wQVbnGbQ_ugPmU069";
const db=window.supabase.createClient(URL,KEY);
let filter="Pendente",rows=[],siteMembers=[],searchTerm="",roleFilter="",selectionMode=false;
const selectedIds=new Set();
const esc=v=>String(v??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=v=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const roleKey=v=>{const x=norm(v);if(x.includes("cura"))return"cura";if(x.includes("gas"))return"gas";if(x.includes("rush"))return"rush";if(x.includes("coringa"))return"coringa";if(x.includes("capitao"))return"capitao";return x};
const msg=(v,bad=false)=>{$("dashboardMessage").textContent=v;$("dashboardMessage").classList.toggle("error",bad)};
const statusOf=r=>String(r.status||"Pendente").trim().toLowerCase();
async function authorize(user){
const {data,error}=await db.from("admins_havoc").select("user_id").eq("user_id",user.id).maybeSingle();
if(error||!data){await db.auth.signOut();$("loginMessage").textContent=error?"Erro ao verificar administrador: "+error.message:"Esta conta não está autorizada como administradora.";return}
$("loginPanel").hidden=true;$("dashboard").hidden=false;$("welcome").textContent="Bem-vindo(a), "+(user.email||"administrador")+".";
await load();
}
async function load(){
$("applications").innerHTML='<p class="loading">Carregando inscrições...</p>';
const [a,m]=await Promise.all([db.from("inscricoes_havoc").select("*").order("id",{ascending:false}).limit(300),db.from("membros_havoc").select("id,nick,id_jogo,ativo")]);
if(a.error){$("applications").innerHTML='<div class="empty">Erro ao carregar inscrições: '+esc(a.error.message)+'</div>';return}
rows=a.data||[];siteMembers=m.error?[]:(m.data||[]);render();
}
function linkedMember(r){return siteMembers.find(m=>(r.jogador_id&&m.id_jogo&&String(m.id_jogo)===String(r.jogador_id))||(m.nick&&norm(m.nick)===norm(r.nick)))}
function alreadyAdded(r){const m=linkedMember(r);return !!m&&m.ativo!==false}
function removed(r){const m=linkedMember(r);return statusOf(r)==="removido"||!!m&&m.ativo===false}
function bindSelection(visible){
const all=$("selectAllApplications");if(all){all.checked=visible.length>0&&visible.every(r=>selectedIds.has(String(r.id)));all.addEventListener("change",()=>{visible.forEach(r=>all.checked?selectedIds.add(String(r.id)):selectedIds.delete(String(r.id)));render()})}
$("applications").querySelectorAll("[data-pick]").forEach(x=>x.addEventListener("change",()=>{x.checked?selectedIds.add(String(x.dataset.pick)):selectedIds.delete(String(x.dataset.pick));render()}));
const toggle=$("toggleSelection");if(toggle)toggle.addEventListener("click",()=>{selectionMode=!selectionMode;if(!selectionMode)selectedIds.clear();render()});
const del=$("deleteSelected");if(del)del.addEventListener("click",async()=>{const ids=[...selectedIds];if(!ids.length)return;if(!confirm("Excluir definitivamente "+ids.length+" inscrição(ões)?"))return;del.disabled=true;const {data,error}=await db.from("inscricoes_havoc").delete().in("id",ids).select("id");if(error){msg("Erro ao excluir: "+error.message,true);del.disabled=false;return}selectedIds.clear();selectionMode=false;msg((data||[]).length+" inscrição(ões) excluída(s).");await load()});
}
function render(){
const base=filter==="AguardandoAdicao"?rows.filter(r=>statusOf(r)==="aprovado"&&!alreadyAdded(r)&&!removed(r)):filter==="Removido"?rows.filter(removed):rows.filter(r=>statusOf(r)===status.toLowerCase());
const term=norm(searchTerm),visible=base.filter(r=>(!term||norm(r.nick).includes(term)||norm(r.nome_completo).includes(term)||norm(r.jogador_id).includes(term))&&(!roleFilter||roleKey(r.funcao)===roleFilter));
const counts=[["Total recebidas",rows.length],["Pendentes",rows.filter(r=>statusOf(r)==="pendente").length],["Aprovadas",rows.filter(r=>statusOf(r)==="aprovado").length],["Reprovadas",rows.filter(r=>statusOf(r)==="reprovado").length]];
let html='<div class="stats">'+counts.map(x=>'<div class="stat"><span>'+x[0]+'</span><strong>'+x[1]+'</strong></div>').join("")+'</div>';
html+='<div class="select-tools">'+(filter==="AguardandoAdicao"?'<label><input type="checkbox" id="selectAllApplications"> Selecionar todas desta aba</label>':'<button class="btn alt" id="toggleSelection">'+(selectionMode?"CANCELAR SELEÇÃO":"SELECIONAR")+'</button>')+(selectionMode||filter==="AguardandoAdicao"?'<button class="btn" id="deleteSelected" '+(selectedIds.size?"":"disabled")+'>EXCLUIR SELECIONADAS ('+selectedIds.size+')</button>':"")+'</div>';
html+='<div class="tools"><label>PROCURAR POR NICK, NOME OU ID<input id="applicationSearch" type="search" value="'+esc(searchTerm)+'" placeholder="Digite para pesquisar"></label><label>FILTRAR POR FUNÇÃO<select id="applicationRole"><option value="">Todas as funções</option>'+["Cura","Rush","Full Gás","Coringa","Capitão"].map(v=>'<option value="'+roleKey(v)+'" '+(roleFilter===roleKey(v)?"selected":"")+'>'+v+'</option>').join("")+'</select></label></div>';
if(!visible.length)html+='<div class="empty"><h3>NENHUMA INSCRIÇÃO</h3><p>Não há candidatos nesta categoria ou busca.</p></div>';
const fields=[["nome_completo","Nome completo"],["nick","Nick"],["jogador_id","ID do jogador"],["idade","Idade"],["nivel_conta","Nível da conta"],["cidade","Cidade"],["whatsapp","WhatsApp"],["funcao","Função"],["patente","Patente"],["disponibilidade_guerras","Disponibilidade para guerras"],["atividade","Atividade"],["acompanha_grupo","Acompanha grupo"],["line_organizada","Line organizada"],["status","Status"]];
html+='<div class="cards">'+visible.map((r,i)=>{
const canAdd=statusOf(r)==="aprovado"||statusOf(r)==="removido",member=linkedMember(r),isActive=alreadyAdded(r);
const digits=String(r.whatsapp||"").replace(/\D/g,""),phone=digits?(digits.startsWith("55")?digits:"55"+digits):"";
const waText="Olá, "+(r.nick||"jogador")+"! Sua inscrição na HAVOC DINASTY foi aprovada! Seja bem-vindo(a) à guilda. Em breve passaremos as próximas orientações.";
const wa=phone&&statusOf(r)==="aprovado"?'<a class="whats" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?phone='+phone+'&text='+encodeURIComponent(waText)+'">WHATSAPP</a>':"";
const add=canAdd?(isActive?'<span class="status">JÁ NO SITE</span>':'<button data-add="'+esc(r.id)+'">'+(statusOf(r)==="removido"?"RESTAURAR NO SITE":"ADICIONAR AO SITE")+'</button>'):"";
return '<article class="card"><div class="cardtop"><div>'+(selectionMode||filter==="AguardandoAdicao"?'<label style="display:flex;align-items:center;gap:7px;margin:0 0 8px"><input style="width:auto" type="checkbox" data-pick="'+esc(r.id)+'" '+(selectedIds.has(String(r.id))?"checked":"")+'> SELECIONAR</label>':"")+'<p class="meta">INSCRIÇÃO #'+esc(r.id)+'</p><h3>'+esc(r.nick)+'</h3><p class="muted">'+esc(r.nome_completo||"")+'</p><span class="status">'+esc(r.status||"Pendente")+'</span></div><div class="actions">'+wa+'<button data-details="'+i+'">VER DETALHES</button>'+(statusOf(r)==="pendente"?'<button class="approve" data-approve="'+esc(r.id)+'">APROVAR</button><button class="reject" data-reject="'+esc(r.id)+'">REPROVAR</button>':"")+add+'<button class="delete" data-delete="'+esc(r.id)+'">EXCLUIR</button></div></div><div class="details" id="details-'+i+'" hidden>'+fields.map(f=>'<div><b>'+f[1]+'</b><span>'+esc(r[f[0]]===true?"Sim":r[f[0]]===false?"Não":r[f[0]])+'</span></div>').join("")+'</div></article>';
}).join("")+'</div>';
$("applications").innerHTML=html;
$("applicationSearch").addEventListener("input",e=>{const p=e.target.selectionStart;searchTerm=e.target.value;render();$("applicationSearch").focus();$("applicationSearch").setSelectionRange(p,p)});
$("applicationRole").addEventListener("change",e=>{roleFilter=e.target.value;render()});
bindSelection(visible);
$("applications").querySelectorAll("[data-details]").forEach(b=>b.addEventListener("click",()=>{const el=$("details-"+b.dataset.details);el.hidden=!el.hidden;b.textContent=el.hidden?"VER DETALHES":"OCULTAR DETALHES"}));
$("applications").querySelectorAll("[data-approve]").forEach(b=>b.addEventListener("click",()=>setStatus(b.dataset.approve,"Aprovado")));
$("applications").querySelectorAll("[data-reject]").forEach(b=>b.addEventListener("click",()=>setStatus(b.dataset.reject,"Reprovado")));
$("applications").querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>removeApplication(b.dataset.delete)));
$("applications").querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>addMember(b.dataset.add)));
}
async function setStatus(id,status){const {error}=await db.from("inscricoes_havoc").update({status}).eq("id",id);if(error){msg("Não foi possível atualizar: "+error.message,true);return}msg("Inscrição marcada como "+status+".");await load()}
async function addMember(id){
const r=rows.find(x=>String(x.id)===String(id));if(!r)return;
const previous=linkedMember(r),payload={nome:r.nome_completo||r.nick,nick:r.nick,id_jogo:r.jogador_id||null,patente:r.patente||null,funcao:r.funcao||null,ativo:true};
if(previous&&previous.ativo!==false){msg("Este jogador já está cadastrado e ativo no site.",true);return}
let error;if(previous)({error}=await db.from("membros_havoc").update(payload).eq("id",previous.id));else({error}=await db.from("membros_havoc").insert(payload));
if(error){msg("Não foi possível adicionar o membro: "+error.message,true);return}
if(statusOf(r)==="removido"){const x=await db.from("inscricoes_havoc").update({status:"Aprovado"}).eq("id",r.id);if(x.error){msg("Membro restaurado, mas não foi possível atualizar o status: "+x.error.message,true);await load();return}}
msg(r.nick+" foi adicionado ao elenco oficial!");await load()
}
async function removeApplication(id){
const r=rows.find(x=>String(x.id)===String(id));if(!r)return;const member=linkedMember(r);
const warning=member&&member.ativo!==false?"Esta inscrição está vinculada a um membro ativo. Ao excluir, ele também será removido do elenco público. Continuar?":"Deseja excluir esta inscrição definitivamente?";
if(!confirm(warning))return;
if(member&&member.ativo!==false){const x=await db.from("membros_havoc").update({ativo:false}).eq("id",member.id);if(x.error){msg("Não foi possível remover o membro: "+x.error.message,true);return}}
const {error}=await db.from("inscricoes_havoc").delete().eq("id",id);if(error){msg("Erro ao excluir inscrição: "+error.message,true);await load();return}msg("Inscrição excluída.");await load()
}
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();$("loginMessage").textContent="Verificando acesso...";const {data,error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});if(error){$("loginMessage").textContent="Não foi possível entrar: "+error.message;return}await authorize(data.user)});
$("logoutButton").addEventListener("click",async()=>{await db.auth.signOut();$("dashboard").hidden=true;$("loginPanel").hidden=false;$("password").value=""});
$("refreshButton").addEventListener("click",load);
document.querySelectorAll("[data-filter]").forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.filter;selectedIds.clear();selectionMode=filter==="AguardandoAdicao";document.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("active",x===b));render()}));
db.auth.getSession().then(({data})=>{if(data.session)authorize(data.session.user)});
})();