/* Original faceted trial meshes; dimensions normalized to the existing rig. */
(() => {
  const G=window.GF,V=G.V3;
  const base=G.Shapes.prototype.create;
  G.Shapes.prototype.create=function(){
    base.call(this);
    const profile=(name,rows,sides=8,offset=Math.PI/8)=>{
      const out=[],p=(r,i)=>{const a=2*Math.PI*i/sides+offset;return [Math.cos(a)*r[1],r[0],Math.sin(a)*r[2]];};
      const face=(a,b,c,ref)=>{let n=V.norm(V.cross(V.sub(b,a),V.sub(c,a)));if(V.dot(n,ref)<0){[b,c]=[c,b];n=V.mul(n,-1);}this.tri(out,a,b,c,n);};
      for(let j=0;j<rows.length-1;j++)for(let i=0;i<sides;i++){
        const a=p(rows[j],i),b=p(rows[j],i+1),c=p(rows[j+1],i+1),d=p(rows[j+1],i),ref=[a[0]+b[0]+c[0]+d[0],0,a[2]+b[2]+c[2]+d[2]];
        face(a,b,c,ref);face(a,c,d,ref);
      }
      for(const [j,sign] of [[0,-1],[rows.length-1,1]])for(let i=0;i<sides;i++)face([0,rows[j][0],0],p(rows[j],i),p(rows[j],i+1),[0,sign,0]);
      this.add(name,out);
    };
    profile('courtTorso',[[-.5,.31,.35],[-.24,.43,.46],[.16,.55,.50],[.40,.48,.40],[.50,.27,.28]]);
    profile('ashTorso',[[-.50,.28,.29],[-.16,.38,.35],[.18,.54,.43],[.37,.47,.36],[.50,.22,.24]],6,Math.PI/6);
    profile('courtHelm',[[-.50,.32,.33],[-.22,.50,.48],[.20,.49,.48],[.42,.32,.35],[.50,.12,.15]]);
    profile('ashHood',[[-.50,.36,.34],[-.19,.49,.45],[.18,.53,.49],[.38,.34,.38],[.50,.08,.15]],6,Math.PI/6);
    profile('plate',[[-.50,.39,.38],[-.27,.52,.50],[.21,.47,.49],[.50,.26,.29]],6,Math.PI/6);
    profile('mantle',[[-.50,.50,.48],[-.10,.46,.48],[.50,.24,.37]],6,Math.PI/6);
    profile('diamond',[[-.50,.04,.04],[0,.50,.50],[.50,.04,.04]],4,0);
    // Same length, different blade silhouette and cross-section. Handle origin remains unchanged.
    if(G.ART.id==='stylized')profile('trialBlade',[[0,.50,.17],[.10,.50,.17],[.69,.40,.14],[.85,.30,.10],[1,.001,.001]],4,0);
    else profile('trialBlade',[[0,.43,.12],[.13,.50,.13],[.77,.32,.10],[1,.001,.001]],4,0);
  };
})();
