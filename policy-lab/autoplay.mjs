// Visibility may suspend the preview; a user takeover disables it for this visit.
export function createAutoplayGate({enabled=true,reducedMotion=false,onPlay,onPause}){
  let allowed=enabled,visible=false,foreground=true,reduced=reducedMotion,active=false;
  function sync(){
    const next=allowed&&visible&&foreground&&!reduced;
    if(next===active)return;
    active=next;(active?onPlay:onPause)();
  }
  return {
    setVisible(value){visible=Boolean(value);sync();},
    setForeground(value){foreground=Boolean(value);sync();},
    setReducedMotion(value){reduced=Boolean(value);sync();},
    takeOver(){allowed=false;sync();}
  };
}

export function playbackDelay(node,speed){
  if(node.terminal)return 1800;
  return (node.key||node.observationRole||node.assetEvent?760:480)/speed;
}
