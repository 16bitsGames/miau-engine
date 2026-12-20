// Stable game and milestone keys. Only the server's copy sets the score.
export const games = {
  lumina:['Lumina',['First Light','Collect an amber sun in Dawn Village.'],['Dawn Keeper','Collect all three amber suns in the village.']],
  kiko:['Kiko and the Three Moons',['Little Spark','Find a flame in the first shrine.'],['Moonlighter','Gather all three flames in the last shrine.']],
  costa:['Costa Veloz',['Around the Bay','Complete a lap.'],['Checkered Flag','Finish the race.']],
  porto:['Port 07',['Dock Patrol','Earn 100 points.'],['Harbor Master','Earn 500 points in one run.']],
  ambar:['Amber Islands',['Foundation','Place a block.'],['Sky Architect','Place 20 blocks in one session.']],
  basquete:['Rooftop 21',['Nothing but Net','Score for your team.'],['Rooftop Royalty','Win a 3×3 game.']],
  futebol:['Horizon Arena',['Goal Rush','Score a goal with your team.'],['Final Whistle','Win a match.']],
  tenis:['Coral Cup',['Breakthrough','Win a point.'],['Court Champion','Win a match.']],
  sinuca:['Aurora Pool',['Cue In','Take a shot.'],['Steady Hand','Take five shots in one session.']],
  graph:['Core Zero',['Power On','Start the generator.'],['Core Rescue','Extract the core.']]
};
export const achievements=Object.entries(games).flatMap(([game,[title,...items]])=>
  items.map(([name,description],i)=>({id:game+'.'+(i+1),game,title,name,description,points:i?75:25})));
