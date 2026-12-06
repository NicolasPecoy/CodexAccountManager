const role=new URLSearchParams(location.search).get('role');
document.title='Account Input Probe - '+(role==='work'?'Work':'Personal');
document.getElementById('heading').textContent='Native input regression test — '+role;
document.getElementById('click').addEventListener('click',()=>{const value=document.getElementById('clicks');value.textContent=String(Number(value.textContent)+1);});
