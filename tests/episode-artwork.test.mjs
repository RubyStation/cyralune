import test from 'node:test';
import assert from 'node:assert/strict';
import {tvmazeShowId,matchEpisodeImage} from '../nyx-static/episode-artwork.js';
const image='https://static.tvmaze.com/uploads/images/medium_landscape/123/456.jpg';
const row=(name,season,number,url=image)=>({name,season,number,type:'regular',image:{medium:url}});
test('accepts catalog show IDs only from TVmaze',()=>{
  assert.equal(tvmazeShowId('https://www.tvmaze.com/shows/48450/jujutsu-kaisen'),'48450');
  assert.equal(tvmazeShowId('https://example.com/shows/48450/x'),null);
  assert.equal(tvmazeShowId('https://www.tvmaze.com.example.com/shows/48450/x'),null);
});
test('matches the exact episode title with punctuation normalization',()=>{
  assert.equal(matchEpisodeImage(['First Episode!'],1,[row('First Episode',1,1)]),image);
  assert.equal(matchEpisodeImage(['Unknown'],1,[row('First Episode',1,1)]),'');
});
test('ambiguous title requires season and episode agreement',()=>{
  const rows=[row('Repeated',1,1),row('Repeated',2,1)];
  assert.equal(matchEpisodeImage(['Repeated','Repeated'],1,rows),'');
  assert.equal(matchEpisodeImage(['Repeated','Repeated'],2,rows,2,1),image);
});
test('rejects untrusted, missing and special artwork',()=>{
  assert.equal(matchEpisodeImage(['First'],1,[row('First',1,1,'https://example.com/image.jpg')]),'');
  assert.equal(matchEpisodeImage(['First'],1,[{name:'First',image:null}]),'');
  assert.equal(matchEpisodeImage(['First'],1,[{...row('First',1,1),type:'special'}]),'');
});
