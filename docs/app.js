"use strict";
const $ = id => document.getElementById(id);
const day = 86400000;
const dates = new Intl.DateTimeFormat("zh-CN", { timeZone:"Asia/Riyadh",year:"numeric",month:"long",day:"numeric" });
const today = new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Riyadh"}).format(new Date());
const fmt = d => dates.format(new Date(d));
const norm = s => s.toLowerCase().replace(/\s/g,"");
let issues;
const tracks = {architecture:"解决方案架构",presales:"软件售前",success:"客户成功",sales:"软件销售",partners:"渠道合作"};
function syncTrack() {
  const filter = $("category").value;
  const key = Object.keys(tracks).find(k => tracks[k]===filter);
  if (location.hash.slice(1)!==(key||"")) history.replaceState(null,"",location.pathname+location.search+(key?"#"+key:""));
  for(const button of $("tracks").children) button.setAttribute("aria-pressed",button.value===filter);
}
function card(job) {
  const el = $("card").content.firstElementChild.cloneNode(true);
  const set = (s, value) => el.querySelector(s).textContent = value;
  set(".company strong", job.company);
  set(".time",job.posted ? fmt(job.posted)+"发布" : "发布日期未注明");
  set("h3",job.title);
  for (const k of ["english","city","experience","summary"]) set("."+k,job[k]);
  set(".req span",job.requirements);
  const expired = job.deadline && job.deadline < today;
  set(".extra", [job.deadline && fmt(job.deadline)+"截止",job.visa,job.salary].filter(Boolean).join(" · "));
  for (const tag of job.tags) {
    const s = document.createElement("span");
    s.textContent = tag;
    el.querySelector(".tags").append(s);
  }
  const a = el.querySelector("a");
  if (expired || !/^https:\/\//.test(job.url)) a.replaceWith(expired?"已截止":"链接不可用");
  else {
    a.href = job.url;
    a.setAttribute("aria-label","官网申请 "+job.company+" "+job.title);
  }
  return el;
}
function render() {
  syncTrack();
  const index = +$("date").value;
  const {date,jobs} = issues[index];
  const start = new Date(Date.parse(date)-6*day).toISOString().slice(0,10);
  const fresh = j => j.posted && j.posted>=start && j.posted<=date;
  const stale = Date.parse(today)-Date.parse(date)>=8*day;
  const latest = !index && !stale;
  $("issue").textContent = "SAUDI TECH WEEKLY  /  VOL. "+String(issues.length-index).padStart(2,"0");
  $("lead").textContent = "本期收录 "+jobs.length+" 个岗位，"+jobs.filter(fresh).length+" 个发布于当周。";
  const keyword = norm($("q").value);
  const visible = jobs.filter(j => j.city.includes($("city").value) &&
    (!$("category").value || j.category===$("category").value) &&
    norm([j.company,j.title,j.english,j.city,j.category,j.experience,j.summary,j.requirements,...j.tags,
      j.category===tracks.architecture?"Solution Architect Solutions Architect 解决方案架构师":""].join(" ")).includes(keyword));
  $("results").replaceChildren();
  const message = latest ? "" : "这是往期快照，岗位可能已关闭，请以官网为准。";
  $("notice").textContent = message + (!jobs.length ? "本期没有发现符合条件的新机会。" :
    !visible.length ? "没有匹配的职位，请调整关键词或重置筛选。" : "");
  if (!visible.length) return;
  const groups = [
    [latest?"本周新发布":"当周新发布", visible.filter(j=>fresh(j)&&!j.senior),""],
    ["其他收录岗位",visible.filter(j=>!fresh(j)&&!j.senior),"这些职位发布较早或未注明日期，收录时仍有申请入口。"],
    ["资深架构岗位",visible.filter(j=>j.senior),"这些岗位要求较长从业经历或技术带队经验，按原招聘日期单独列出。"]
  ];
  for (const [title,list,hint] of groups) {
    if (!list.length && (visible.length!==jobs.length || hint || jobs.some(fresh))) continue;
    const section = document.createElement("section");
    const h = document.createElement("h2");
    const count = document.createElement("span");
    count.textContent = list.length;
    h.append(title,count);
    section.append(h);
    if (hint || !list.length) {
      const p = document.createElement("p");
      p.className = "hint";
      p.textContent = hint || "本期未发现可核实发布日期的新岗位。";
      section.append(p);
    }
    const grid = document.createElement("div");
    grid.className = "grid";
    grid.append(...list.map(card));
    section.append(grid);
    $("results").append(section);
  }
}
function reset(initial = "") {
  $("q").value = $("city").value = "";
  const issue = issues[+$("date").value];
  const categories = [...new Set(issue.jobs.map(j=>j.category))];
  $("category").replaceChildren(new Option("全部方向",""),...categories.map(c=>new Option(c,c)));
  $("tracks").replaceChildren();
  for (const name of Object.values(tracks)) {
    const n=issue.jobs.filter(j=>j.category===name).length;
    if(!n) continue;
    const button=document.createElement("button");
    button.type="button";
    button.value=name;
    button.textContent=name+"  "+n;
    button.onclick=()=>{
      $("category").value=$("category").value===name?"":name;
      render();
    };
    $("tracks").append(button);
  }
  if(categories.includes(initial)) $("category").value=initial;
  render();
}
async function init(){
  const response = await fetch("./issues.json",{cache:"no-cache"});
  if (!response.ok) throw Error("数据暂不可用");
  issues = await response.json();
  $("date").replaceChildren(...issues.map(({date},i)=>new Option(fmt(date)+" · 第 "+(issues.length-i)+" 期",i)));
  $("date").addEventListener("change",reset);
  $("filters").addEventListener("input",render);
  $("reset").addEventListener("click",reset);
  window.addEventListener("hashchange",()=>reset(tracks[location.hash.slice(1)]));
  reset(tracks[location.hash.slice(1)]);
}
init().catch(()=>{ $("notice").textContent="周刊暂时无法加载，请稍后刷新页面。"; });
