import '../../styles.css';
import '../../worlds.css';
import '../../universe-nav.css';
import '../../cosmos-player.css';
import '../../atlas.css';
import '../../districts.css';
import '../../city.css';
import '../../ear-room.css';
import '../../passage.css';

// The lightweight player, globe and street distances travel together.
// Three, GLTFLoader and the cast are only requested on a walk.
import '../../universe-nav.js';
import '../../cosmos-player.js';
import '../../starfield.js';
import '../../planet-renderer.js';
import '../../places.js';
import '../../tides.js';
import '../../districts.js';
import '../../visit.js';
import '../../ear-score.js';
import '../../ear-guide.js';
import '../../ear-chart.js';
import '../../ear-room.js';
import '../../planet-atlas.js';
import {distances} from './city/network.js';

window.PlanetAtlas.distances=distances;
