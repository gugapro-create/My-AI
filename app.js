const chat = document.getElementById("chat");
const input = document.getElementById("input");
const API_KEY = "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"; // ← ÖZ KEYIŇI GOÝ
let dark = true;

// MEMORY
let memory = {
  name: localStorage.getItem("ai_name")||"",
  lastTopic:""
};

// CHAT HISTORY
window.onload=()=>{const saved=localStorage.getItem("chat");if(saved)chat.innerHTML=saved;};
function saveChat(){localStorage.setItem("chat",chat.innerHTML);}
function add(text,cls){const div=document.createElement("div");div.className="msg "+cls;div.innerText=text;chat.appendChild(div);chat.scrollTop=chat.scrollHeight;saveChat();}

// ----------------- OFFLINE AI -----------------
const offlineAI = {
  greetings:{keys:["salam","hello","hi"],replies:["Salam 👋 Offline ýagdaýda-da seni diňleýärin.","Salam! Internet ýok, ýöne dowam edip bileris 😊"]},
  identity:{keys:["kim sen","näme sen"],replies:["Men seniň özüň ýasan emeli intellekt programmaň.","Men offline AI kömekçi."]},
  abilities:{keys:["näme edip bilýäň","kömek"],replies:["Offline: gürrüň, dil öwretmek, maslahat, komandalar.","Internet ýok wagty-da seni goldaýaryn."]},
  thanks:{keys:["sag bol","thanks"],replies:["Hoş gördüň 😊","Hemme wagt taýýar!"]}
};

// LANGUAGE TEACHER
function languageTeacher(text){
  const t=text.toLowerCase();
  if(t.startsWith("söz")){const word=t.replace("söz","").trim();return `"${word}" — bu öwrenilýän söz. Ony sözlemde ulanyp bilersiň.`;}
  if(t.startsWith("mysal")) return "Mysal: I love learning languages.";
  return null;
}

// COMMAND HANDLER
function commandHandler(text){
  const t=text.toLowerCase();
  if(t.includes("chat arassala")){chat.innerHTML="";return "Chat arassalandy 🧹";}
  if(t.includes("tema çalyş")){document.body.classList.toggle("dark");return "Tema çalşyldy 🎨";}
  return null;
}

// MEMORY HANDLER
function memoryHandler(text){
  const t=text.toLowerCase();
  if(t.startsWith("meniň adym")){memory.name=t.replace("meniň adym","").trim();localStorage.setItem("ai_name",memory.name);return `Gowy, ${memory.name}. Adyňy ýatda sakladym 🧠`;}
  if(t.includes("meniň adym näme")){return memory.name?`Seniň adyň ${memory.name} 🙂`:"Entäk adyňy bilmok. 'Meniň adym ...' diýip ýaz.";}
  return null;
}

// OFFLINE AI SMART REPLY
function offlineReplySmart(text){
  let result;
  result=memoryHandler(text);if(result)return result;
  result=commandHandler(text);if(result)return result;
  result=languageTeacher(text);if(result)return result;
  const t=text.toLowerCase();
  for(let intent in offlineAI){for(let key of offlineAI[intent].keys){if(t.includes(key)){const replies=offlineAI[intent].replies;return replies[Math.floor(Math.random()*replies.length)];}}}
  return "Internet ýok. Ýöne: 'kömek', 'meniň adym...', 'söz hello' diýip gör 🙂";
}

// ----------------- SEND -----------------
async function send(){
  const text=input.value.trim();
  if(!text)return;
  add(text,"user");input.value="";

  if(!navigator.onLine){
    const reply=offlineReplySmart(text);
    add(reply,"ai");speak(reply);return;
  }

  const mode=document.getElementById("mode").value;
  const res=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+API_KEY},body:JSON.stringify({model:"gpt-4o-mini",messages:[{role:"system",content:`You are a ${mode} multilingual AI. First correct grammar, then answer same language.`},{role:"user",content:text}]})});
  const data=await res.json();
  const reply=data.choices[0].message.content;
  add(reply,"ai");speak(reply);
}

// ----------------- VOICE INPUT -----------------
function voice(){const r=new webkitSpeechRecognition();r.lang="auto";r.onresult=e=>input.value=e.results[0][0].transcript;r.start();}
function speak(text){const u=new SpeechSynthesisUtterance(text);speechSynthesis.speak(u);}
function toggleTheme(){dark=!dark;document.body.style.background=dark?"#0f2027":"#eee";}

// ----------------- AUDIO → TEXT → TERJIME -----------------
async function transcribe(){
  const file=document.getElementById("audioFile").files[0];
  if(!file){alert("Audio faýl saýla");return;}
  add("🎧 Audio iberildi...","user");
  const form=new FormData();form.append("file",file);form.append("model","whisper-1");
  const res=await fetch("https://api.openai.com/v1/audio/transcriptions",{method:"POST",headers:{"Authorization":"Bearer "+API_KEY},body:form});
  const data=await res.json();
  const text=data.text;
  add("📝 Tanalan tekst: "+text,"ai");
  translateText(text);
}
async function translateText(text){
  const res=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+API_KEY},body:JSON.stringify({model:"gpt-4o-mini",messages:[{role:"system",content:"Detect language, correct grammar, then translate to Turkmen. If Turkmen, improve grammar."},{role:"user",content:text}]})});
  const data=await res.json();
  add("🌍 Terjime: "+data.choices[0].message.content,"ai");
}

// ----------------- LIVE SUBTITLE -----------------
let liveRec=null;
function toggleLive(){
  if(liveRec){liveRec.stop();liveRec=null;document.getElementById("subtitle").innerText="";document.getElementById("subtitleTr").innerText="";return;}
  liveRec=new webkitSpeechRecognition();
  liveRec.continuous=true;liveRec.interimResults=true;liveRec.lang="auto";
  liveRec.onresult=async (e)=>{
    let text="";
    for(let i=e.resultIndex;i<e.results.length;i++) text+=e.results[i][0].transcript;
    document.getElementById("subtitle").innerText="📝 "+text;
    if(navigator.onLine && text.length>5){
      const res=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+API_KEY},body:JSON.stringify({model:"gpt-4o-mini",messages:[{role:"system",content:"Translate the text to Turkmen. Keep it short."},{role:"user",content:text}]})});
      const data=await res.json();
      document.getElementById("subtitleTr").innerText="🌍 "+data.choices[0].message.content;
    }
  };
  liveRec.start();
}