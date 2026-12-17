import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('./index.html',import.meta.url),'utf8');
test('loads route graph store, A* engine and objective path builder in dependency order',()=>{
 const store=html.indexOf('<script src="/route-graph-store.js"></script>');
 const graph=html.indexOf('<script src="/walkable-route-graph.js"></script>');
 const builder=html.indexOf('<script src="/route-path-builder.js"></script>');
 const app=html.indexOf('<script>\n(()=>{');
 assert.ok(store>=0&&graph>=0&&builder>=0&&app>builder);
 assert.ok(store<app&&graph<builder&&builder<app);
});
test('exposes graph creation, mode/season isolation and manual road editing controls',()=>{
 for(const id of ['routeGraphMode','routeGraphSeason','routeGraphLoad','routeGraphSyncNodes','routeGraphFrom','routeGraphTo','routeGraphCost','routeGraphTerrain','routeGraphDanger','routeGraphVerified','routeGraphSource','routeGraphAddEdge','routeGraphEdges'])assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(html,/routeGraphSyncNodes/);
 assert.match(html,/putRouteGraph/);
});
test('route generation calls A* path builder and refuses unreachable segments',()=>{
 assert.match(html,/NovaRoutePathBuilder\.buildRoadAwareObjectiveRoute/);
 assert.match(html,/result\.status==='unreachable'/);
 assert.match(html,/不会用直线冒充实际路线/);
});
test('A* path geometry is drawn and route path state is saved and validated',()=>{
 assert.match(html,/state\.routePath\?\.length/);
 assert.match(html,/m\.routePath=state\.routePath/);
 assert.match(html,/A\* 路径节点记录无效/);
});
test('route graph only uses verified roads and current image-bound points',()=>{
 assert.match(html,/pointBelongsToImage\(p,imageKey\)/);
 assert.match(html,/routeGraphVerified/);
 assert.match(html,/已核实道路/);
});
