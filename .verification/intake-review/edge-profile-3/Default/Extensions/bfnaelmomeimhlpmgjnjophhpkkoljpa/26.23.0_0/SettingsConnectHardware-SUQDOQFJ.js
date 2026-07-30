import{a as N,c as F,d as G,g as I}from"./chunk-XQTGUQTH.js";import{a as x}from"./chunk-LQON763I.js";import"./chunk-OVU2M6BL.js";import{a as D}from"./chunk-KCMMZ5QQ.js";import"./chunk-KDBI3JPA.js";import"./chunk-BYFS3TQB.js";import"./chunk-IUKKSTKJ.js";import"./chunk-MBCSJEGO.js";import"./chunk-TOQXHPN7.js";import"./chunk-XEUXN7RN.js";import"./chunk-EFZTUFY3.js";import"./chunk-K3AOJOH2.js";import"./chunk-Y5XXXNG7.js";import"./chunk-UQICHY5Y.js";import"./chunk-E4N4NXEI.js";import{a as L}from"./chunk-ZINRNLNK.js";import"./chunk-VE4NIVEO.js";import"./chunk-ENWZTLJM.js";import"./chunk-S2M7NSER.js";import"./chunk-KDJVLNQS.js";import"./chunk-UCPS332Z.js";import"./chunk-PA2NRDYY.js";import"./chunk-56R56TYG.js";import"./chunk-MJUPLZYU.js";import"./chunk-CWGBME4H.js";import"./chunk-AEQ3DFET.js";import"./chunk-KSUKVSPI.js";import{a as C}from"./chunk-YRODW3MP.js";import"./chunk-EA7B56C4.js";import"./chunk-4EJ4AOZK.js";import"./chunk-FDNA4H5Z.js";import"./chunk-E4NJOSTT.js";import"./chunk-GNRXAEDF.js";import"./chunk-CYC7KLZA.js";import"./chunk-OH7B4SAJ.js";import"./chunk-7ADOSQWX.js";import"./chunk-T4ESMUQX.js";import"./chunk-EOII3ZM4.js";import"./chunk-LMZXFHJL.js";import"./chunk-4AQPJCXC.js";import"./chunk-BBBPNP7D.js";import"./chunk-ZMMLPBFO.js";import"./chunk-4XIGS22B.js";import"./chunk-QI3CYEXS.js";import{q as _}from"./chunk-HBG4WHDI.js";import{c as s}from"./chunk-IPTFNMYO.js";import{a as y}from"./chunk-QQJPKFTO.js";import"./chunk-3RZ6H23F.js";import"./chunk-M6PKBNQG.js";import"./chunk-KS7AKYDM.js";import"./chunk-YVS3DKJP.js";import"./chunk-IBYEQZRF.js";import"./chunk-BOY65WXH.js";import"./chunk-M2B4FX7F.js";import"./chunk-CIOYCTBM.js";import"./chunk-JJCOZC5W.js";import"./chunk-6BQJSGIC.js";import"./chunk-EHCFA42H.js";import"./chunk-UPPQC44E.js";import"./chunk-OJPBMZQC.js";import"./chunk-2TXAGW6Z.js";import"./chunk-CYENH7PC.js";import{A as O,s as $}from"./chunk-35VOVSNO.js";import"./chunk-PQHPJQT2.js";import"./chunk-GY54NKDF.js";import"./chunk-SXX6REWH.js";import"./chunk-TE2FIJD4.js";import{B as E,T as P,Vb as R,Zb as T,e as z,f as u,qb as e}from"./chunk-IBO3FIA4.js";import"./chunk-MU624T2O.js";import"./chunk-JGTM4BNO.js";import"./chunk-U7OZEJ4F.js";import"./chunk-ZRGHR2IN.js";import{a as g,g as l,i as n,n as i}from"./chunk-TSHWMJEM.js";n();i();var f=l(z(),1);n();i();n();i();var M=s(C)`
  cursor: pointer;
  width: 24px;
  height: 24px;
  transition: background-color 200ms ease;
  background-color: ${t=>t.$isExpanded?e.colors.legacy.black:e.colors.legacy.elementAccent} !important;
  :hover {
    background-color: ${e.colors.legacy.gray};
    svg {
      fill: white;
    }
  }
  svg {
    fill: ${t=>t.$isExpanded?"white":e.colors.legacy.textDiminished};
    transition: fill 200ms ease;
    position: relative;
    ${t=>t.top?`top: ${t.top}px;`:""}
    ${t=>t.right?`right: ${t.right}px;`:""}
  }
`;var o=l(u(),1),K=s(L).attrs({justify:"space-between"})`
  background-color: ${e.colors.legacy.areaBase};
  padding: 10px 16px;
  border-bottom: 1px solid ${e.colors.legacy.borderDiminished};
  height: 46px;
  opacity: ${t=>t.opacity??"1"};
`,Q=s.div`
  display: flex;
  margin-left: 10px;
  > * {
    margin-right: 10px;
  }
`,W=s.div`
  width: 24px;
  height: 24px;
`,X=g(({onBackClick:t,totalSteps:c,currentStepIndex:d,isHidden:m,showBackButtonOnFirstStep:r,showBackButton:S=!0})=>(0,o.jsxs)(K,{opacity:m?0:1,children:[S&&(r||d!==0)?(0,o.jsx)(M,{right:1,onClick:t,children:(0,o.jsx)(_,{})}):(0,o.jsx)(W,{}),(0,o.jsx)(Q,{children:E(c).map(p=>{let h=p<=d?e.colors.legacy.spotBase:e.colors.legacy.elementAccent;return(0,o.jsx)(C,{diameter:12,color:h},p)})}),(0,o.jsx)(W,{})]}),"StepHeader");n();i();var a=l(u(),1),Z=g(()=>{let{mutateAsync:t}=O(),{hardwareStepStack:c,pushStep:d,popStep:m,currentStep:r,setOnConnectHardwareAccounts:S,setOnConnectHardwareDone:b,setExistingAccounts:p}=N(),{data:h=[],isFetched:H,isError:v}=$(),w=P(c,(k,q)=>k?.length===q.length),J=c.length>(w??[]).length,B=w?.length===0,U={initial:{x:B?0:J?150:-150,opacity:B?1:0},animate:{x:0,opacity:1},exit:{opacity:0},transition:{duration:.2}},V=(0,f.useCallback)(()=>{r()?.props.preventBack||(r()?.props.onBackCallback&&r()?.props.onBackCallback?.(),m())},[r,m]);return D(()=>{S(async k=>{await t(k),await y.set(x,!await y.get(x))}),b(()=>self.close()),d((0,a.jsx)(I,{}))},c.length===0),(0,f.useEffect)(()=>{p({data:h,isFetched:H,isError:v})},[h,H,v,p]),(0,a.jsxs)(F,{children:[(0,a.jsx)(X,{totalSteps:3,onBackClick:V,showBackButton:!r()?.props.preventBack,currentStepIndex:c.length-1}),(0,a.jsx)(R,{mode:"wait",children:(0,a.jsx)(T.div,{style:{display:"flex",flexGrow:1},...U,children:(0,a.jsx)(G,{children:r()})},`${c.length}_${w?.length}`)})]})},"SettingsConnectHardware"),Tt=Z;export{Tt as default};
//# sourceMappingURL=SettingsConnectHardware-SUQDOQFJ.js.map
