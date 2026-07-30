import{a as f,c as m}from"./chunk-OQ6CKISR.js";import{a as F}from"./chunk-OVU2M6BL.js";import"./chunk-KHSH6DVR.js";import{F as w,X as R}from"./chunk-TOQXHPN7.js";import"./chunk-XEUXN7RN.js";import"./chunk-EFZTUFY3.js";import"./chunk-K3AOJOH2.js";import"./chunk-Y5XXXNG7.js";import"./chunk-UQICHY5Y.js";import"./chunk-E4N4NXEI.js";import"./chunk-ZINRNLNK.js";import"./chunk-VE4NIVEO.js";import"./chunk-ENWZTLJM.js";import"./chunk-S2M7NSER.js";import"./chunk-KDJVLNQS.js";import"./chunk-UCPS332Z.js";import"./chunk-PA2NRDYY.js";import"./chunk-56R56TYG.js";import"./chunk-MJUPLZYU.js";import"./chunk-CWGBME4H.js";import"./chunk-AEQ3DFET.js";import"./chunk-KSUKVSPI.js";import"./chunk-YRODW3MP.js";import"./chunk-EA7B56C4.js";import"./chunk-FDNA4H5Z.js";import"./chunk-E4NJOSTT.js";import"./chunk-GNRXAEDF.js";import"./chunk-CYC7KLZA.js";import"./chunk-OH7B4SAJ.js";import"./chunk-EOII3ZM4.js";import"./chunk-LMZXFHJL.js";import"./chunk-4AQPJCXC.js";import"./chunk-BBBPNP7D.js";import"./chunk-ZMMLPBFO.js";import"./chunk-4XIGS22B.js";import{c as T,d as b}from"./chunk-QI3CYEXS.js";import{Za as s}from"./chunk-HBG4WHDI.js";import{c as t}from"./chunk-IPTFNMYO.js";import"./chunk-3RZ6H23F.js";import"./chunk-M6PKBNQG.js";import"./chunk-KS7AKYDM.js";import"./chunk-YVS3DKJP.js";import"./chunk-IBYEQZRF.js";import"./chunk-BOY65WXH.js";import"./chunk-M2B4FX7F.js";import"./chunk-CIOYCTBM.js";import"./chunk-JJCOZC5W.js";import"./chunk-6BQJSGIC.js";import"./chunk-EHCFA42H.js";import"./chunk-UPPQC44E.js";import"./chunk-OJPBMZQC.js";import"./chunk-2TXAGW6Z.js";import"./chunk-CYENH7PC.js";import"./chunk-35VOVSNO.js";import"./chunk-PQHPJQT2.js";import"./chunk-GY54NKDF.js";import{Mb as B,pb as l,wb as x}from"./chunk-SXX6REWH.js";import"./chunk-TE2FIJD4.js";import{Fb as I,e as M,f as h,qb as a,t as C}from"./chunk-IBO3FIA4.js";import"./chunk-MU624T2O.js";import"./chunk-JGTM4BNO.js";import"./chunk-U7OZEJ4F.js";import"./chunk-ZRGHR2IN.js";import{a as d,g as c,i as y,n as g}from"./chunk-TSHWMJEM.js";y();g();var k=c(M(),1);var n=c(h(),1),E=t.div`
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow-y: scroll;
`,N=t.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 90px;
`,S=t(s).attrs({size:28,weight:500,color:a.colors.legacy.textBase})`
  margin: 16px;
`,V=t(s).attrs({size:14,weight:400,lineHeight:17,color:a.colors.legacy.textDiminished})`
  max-width: 275px;

  span {
    color: white;
  }
`,$=d(({networkId:o,token:r})=>{let{t:e}=C(),{handleHideModalVisibility:p}=R(),u=(0,k.useCallback)(()=>{p("insufficientBalance")},[p]),v=o&&x(B(l.getChainID(o))),{canBuy:P,openBuy:D}=w({caip19:v||"",context:"modal",analyticsEvent:"fiatOnrampFromInsufficientBalance",entryPoint:"insufficientBalance"}),i=o?l.getTokenSymbol(o):e("tokens");return(0,n.jsxs)(E,{children:[(0,n.jsx)("div",{children:(0,n.jsxs)(N,{children:[(0,n.jsx)(F,{type:"failure",backgroundWidth:75}),(0,n.jsx)(S,{children:e("insufficientBalancePrimaryText",{tokenSymbol:i})}),(0,n.jsx)(V,{children:e("insufficientBalanceSecondaryText",{tokenSymbol:i})}),r?(0,n.jsxs)(I,{borderRadius:8,gap:1,marginTop:32,width:"100%",children:[(0,n.jsx)(f,{label:e("insufficientBalanceRemaining"),children:(0,n.jsx)(m,{color:a.colors.legacy.spotNegative,children:`${r.balance} ${i}`})}),(0,n.jsx)(f,{label:e("insufficientBalanceRequired"),children:(0,n.jsx)(m,{children:`${r.required} ${i}`})})]}):null]})}),P?(0,n.jsx)(b,{primaryText:e("buyAssetInterpolated",{tokenSymbol:i}),onPrimaryClicked:D,secondaryText:e("commandCancel"),onSecondaryClicked:u}):(0,n.jsx)(T,{onClick:u,children:e("commandCancel")})]})},"InsufficientBalance"),X=$;export{$ as InsufficientBalance,X as default};
//# sourceMappingURL=InsufficientBalance-UV5C7FRF.js.map
