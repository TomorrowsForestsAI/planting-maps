import test from 'node:test';
import assert from 'node:assert/strict';
import {metrics,metres,outline,collection} from './measure.mjs';
import {parseFeatures} from './import-features.mjs';
const pts=a=>a.map(([lat,lon])=>({lat,lon}));
const square=pts([[50.75044955,-2.35070859],[50.75044955,-2.34929141],[50.74955045,-2.34929141],[50.74955045,-2.35070859]]);
const scotland=pts([[57.01,-4.031],[57.014,-4.016],[57.008,-4.009],[57.004,-4.025]]);
const sheet={id:'test site',frame:{o:[50.74,-2.36],a:[0,0.02],b:[0.02,0],det:-0.0004,box:[10,10,300,400]}};
test('site-scale results agree with independent GeographicLib WGS84 inverse and polygon calculations',()=>{
  for(const [poly,length,area] of [[square,400.07083307108974,10003.54196536541],[scotland,3636.88689908241,805147.3497142792]]){
    const m=metrics('area',poly);assert.ok(m.valid);assert.ok(Math.abs(m.length-length)<0.001);assert.ok(Math.abs(m.area-area)<0.02);
    assert.ok(Math.abs(metrics('area',poly.toReversed()).area-area)<0.02);
  }
  assert.ok(Math.abs(metres(...square.slice(0,2))-100.0154407604654)<0.001);
});
test('invalid and self-crossing geometries cannot be saved or imported',()=>{
  assert.equal(metrics('area',[square[0],square[2],square[1],square[3]]).valid,false);
  assert.equal(metrics('area',square.slice(0,2)).valid,false);
  assert.equal(metrics('line',[square[0],square[0]]).valid,false);
  const bad={type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:[5,80]}}]};
  assert.throws(()=>parseFeatures(bad,sheet,'Test'),/outside/);
});
test('TF circle and GPS timestamps survive GeoJSON round trip',()=>{
  const circle={name:'Treeline',kind:'circle',layer:'Field pins',points:square.slice(0,2)};
  const track={...circle,kind:'track',points:square.map((p,i)=>({...p,time:1000+i}))};
  for(const p of outline(circle))assert.ok(Math.abs(metres(p,circle.points[0])-metres(...circle.points))<0.001);
  const fc=collection([], [circle,track]),result=parseFeatures(fc,sheet,'New layer');
  assert.equal(result.features[0].kind,'circle');
  assert.deepEqual(result.features[1].points,track.points);
});
