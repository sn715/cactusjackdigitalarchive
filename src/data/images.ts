// Images from Wikimedia Commons, each under the license credited in `credit`.
// Fetched once, downscaled to 640px and bundled. Nodes not listed here use the generated placeholder.

import i_cactus_jack from './images/cactus-jack.jpg';
import i_nike from './images/nike.jpg';
import i_virgil_abloh from './images/virgil-abloh.jpg';
import i_ye from './images/ye.jpg';
import i_astroworld_park from './images/astroworld-park.jpg';
import i_kid_cudi from './images/kid-cudi.jpg';
import i_mies from './images/mies.jpg';
import i_crown_hall from './images/crown-hall.jpg';
import i_frank_lloyd_wright from './images/frank-lloyd-wright.jpg';
import i_duchamp_fountain from './images/duchamp-fountain.jpg';
import i_bauhaus from './images/bauhaus.jpg';
import i_astrodome from './images/astrodome.jpg';
import i_colosseum from './images/colosseum.jpg';
import i_disneyland from './images/disneyland.jpg';
import i_louis_vuitton from './images/louis-vuitton.jpg';
import i_uncle_luke from './images/uncle-luke.jpg';
import i_drake from './images/drake.jpg';
import i_epic_games from './images/epic-games.jpg';
import i_marshmello_concert from './images/marshmello-concert.jpg';
import i_run_dmc from './images/run-dmc.jpg';
import i_apollo_11 from './images/apollo-11.jpg';
import i_michael_jordan from './images/michael-jordan.jpg';
import i_stevie_wonder from './images/stevie-wonder.jpg';
import i_tame_impala from './images/tame-impala.jpg';
import i_travis_scott from './images/travis-scott.jpg';
import i_air_jordan_1 from './images/air-jordan-1.jpg';
import i_off_white from './images/off-white.jpg';
import i_raf_simons from './images/raf-simons.jpg';
import i_notorious_big from './images/notorious-big.jpg';
import i_dj_screw from './images/dj-screw.jpg';
import i_houston from './images/houston.jpg';

export type NodeImage = { src: string; alt: string; credit: { label: string; url: string } };

export const IMAGES: Record<string, NodeImage> = {
  'cactus-jack': { src: i_cactus_jack, alt: "The Cactus Jack logo: the words \"Cactus\" and \"Jack\" hand-lettered in a cross, with three rays above", credit: { label: "Image: Cactus Jack Records & Grand Hustle Records, Public domain, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Cactus_Jack_Records_-_Logo.svg" } },
  'nike': { src: i_nike, alt: "Nike's world headquarters campus in Beaverton, Oregon", credit: { label: "Image: Gary Halvorson, Oregon State Archives, CC BY 4.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Nike_Campus,_Beaverton_-_DPLA_-_ffa63f1bbaf5cd21aeada3d3978db2b0.jpg" } },
  'virgil-abloh': { src: i_virgil_abloh, alt: "Virgil Abloh at Paris Fashion Week, 2019", credit: { label: "Image: Myles Kalus Anak Jihem, CC BY-SA 4.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Virgil_Abloh_Paris_Fashion_Week_Autumn_Winter_2019_(cropped).jpg" } },
  'ye': { src: i_ye, alt: "Ye (Kanye West) at the Tribeca Film Festival, 2009", credit: { label: "Image: David Shankbone, Public domain, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Kanye_West_at_the_2009_Tribeca_Film_Festival_(crop_2).jpg" } },
  'astroworld-park': { src: i_astroworld_park, alt: "The entrance gate of Six Flags AstroWorld in Houston", credit: { label: "Image: Chris Hagerman, CC BY 2.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Six_Flags_Astroworld_entrance_gate.jpg" } },
  'kid-cudi': { src: i_kid_cudi, alt: "Kid Cudi performing in 2010", credit: { label: "Image: brinsknaps, CC BY-SA 2.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Kid_Cudi_2010_2_(crop).jpg" } },
  'mies': { src: i_mies, alt: "Portrait of Ludwig Mies van der Rohe, 1960", credit: { label: "Image: Unknown author, Public domain, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Ludwig_Mies_van_der_Rohe_in_Arts_%26_Architecture,_June_1960_issue.jpg" } },
  'crown-hall': { src: i_crown_hall, alt: "S.R. Crown Hall, Mies van der Rohe's glass-and-steel building at the Illinois Institute of Technology", credit: { label: "Image: Arturo Duarte Jr., CC BY-SA 3.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:S.R._Crown_Hall.jpg" } },
  'frank-lloyd-wright': { src: i_frank_lloyd_wright, alt: "Portrait of Frank Lloyd Wright", credit: { label: "Image: Al Ravenna, New York World-Telegram and the Sun, Public domain, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Frank_Lloyd_Wright_portrait.jpg" } },
  'duchamp-fountain': { src: i_duchamp_fountain, alt: "Marcel Duchamp's Fountain, a porcelain urinal signed \"R. Mutt\", photographed by Alfred Stieglitz in 1917", credit: { label: "Image: Marcel Duchamp / Alfred Stieglitz, Public domain, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Marcel_Duchamp,_1917,_Fountain,_photograph_by_Alfred_Stieglitz.jpg" } },
  'bauhaus': { src: i_bauhaus, alt: "The Bauhaus building in Dessau, Germany", credit: { label: "Image: Spyrosdrakopoulos, CC BY-SA 4.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:6265_Dessau.JPG" } },
  'astrodome': { src: i_astrodome, alt: "The Astrodome in Houston, 2014", credit: { label: "Image: EricEnfermero, CC BY-SA 3.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Reliant_Astrodome_in_January_2014.jpg" } },
  'colosseum': { src: i_colosseum, alt: "The Colosseum in Rome, 2020", credit: { label: "Image: FeaturedPics, CC BY-SA 4.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Colosseo_2020.jpg" } },
  'disneyland': { src: i_disneyland, alt: "Sleeping Beauty Castle at Disneyland, 2024", credit: { label: "Image: Parksfan1955, CC0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Sleeping_Beauty_Castle_-_February_2024.png" } },
  'louis-vuitton': { src: i_louis_vuitton, alt: "The Louis Vuitton building at 101 Avenue des Champs-Élysées, Paris", credit: { label: "Image: Gecina, CC BY-SA 4.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Gecina_-101_champs_elysees.jpg" } },
  'uncle-luke': { src: i_uncle_luke, alt: "Portrait of Luther \"Uncle Luke\" Campbell", credit: { label: "Image: David Cabrera, CC BY-SA 4.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Luther_Campbell_by_David_Cabrera.jpg" } },
  'drake': { src: i_drake, alt: "Drake at the premiere of The Carter Effect, 2017", credit: { label: "Image: GabboT, CC BY-SA 2.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Drake_at_The_Carter_Effect_2017_(36818935200)_(cropped).jpg" } },
  'epic-games': { src: i_epic_games, alt: "Inside an Epic Games office", credit: { label: "Image: Sergey Galyonkin from Berlin, Germany, CC BY-SA 2.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Epic_Games_office.jpg" } },
  'marshmello-concert': { src: i_marshmello_concert, alt: "Marshmello performing in his white helmet at Open Beatz festival, 2016", credit: { label: "Image: Stefan Brending (2eight), CC BY-SA 3.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:2016_Open_Beatz_-_Marshmello_-_by_2eight_-DSC_4448.jpg" } },
  'run-dmc': { src: i_run_dmc, alt: "Single cover for Run-DMC's \"My Adidas\" / \"Peter Piper\"", credit: { label: "Image: Profile Records, Public domain, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Run%E2%80%93D.M.C._-_My_Adidas-Peter_Piper.jpg" } },
  'apollo-11': { src: i_apollo_11, alt: "Buzz Aldrin standing on the Moon during Apollo 11, photographed by Neil Armstrong", credit: { label: "Image: Neil A. Armstrong, Public domain, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:A_Man_on_the_Moon,_AS11-40-5903_(cropped).jpg" } },
  'michael-jordan': { src: i_michael_jordan, alt: "Michael Jordan courtside with Ahmad Rashad", credit: { label: "Image: Zach Catanzareti Photo, CC BY 2.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Michael_jordan_admad_rashad_(51276390562)_(cropped).jpg" } },
  'stevie-wonder': { src: i_stevie_wonder, alt: "Stevie Wonder performing at British Summer Time, Hyde Park, 2019", credit: { label: "Image: Raph_PH, CC BY 2.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:SWonderBSTHyde060719-72_(cropped).jpg" } },
  'tame-impala': { src: i_tame_impala, alt: "Tame Impala performing at Flow Festival, Helsinki, 2019", credit: { label: "Image: Raph_PH, CC BY 2.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Tame_Impala_at_Flow_Festival_Helsinki_Aug_10_2019_-24.jpg" } },
  'travis-scott': { src: i_travis_scott, alt: "Travis Scott performing on the DAMN. Tour, 2017", credit: { label: "Image: Kenny Sun from Boston, CC BY 2.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Travis_Scott_The_DAMN._Tour_(cropped).jpg" } },
  'air-jordan-1': { src: i_air_jordan_1, alt: "A pair of Air Jordan 1 Retro High OG sneakers", credit: { label: "Image: HI 622, CC BY-SA 4.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Air_Jordan_1_Retro_High_OG_CO._Japan_silver.jpg" } },
  'off-white': { src: i_off_white, alt: "Off-White × Nike Air Force 1 \"MCA\" sneakers in light blue with a red zip tie", credit: { label: "Image: Puppyc, CC BY-SA 4.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Off-White_x_Nike_Air_Force_1_%22MCA%22.png" } },
  'raf-simons': { src: i_raf_simons, alt: "Backstage at the Raf Simons Autumn/Winter 2007 show", credit: { label: "Image: Orgito, CC BY-SA 4.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Backstageraf.jpg" } },
  'notorious-big': { src: i_notorious_big, alt: "Commemorative MetroCards showing The Notorious B.I.G., 2022", credit: { label: "Image: Metropolitan Transportation Authority of the State of New York, CC BY 2.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Notorious_B.I.G._MetroCards_(52089627690).jpg" } },
  'dj-screw': { src: i_dj_screw, alt: "DJ Screw in a blue cap and white T-shirt", credit: { label: "Image: Lefiyaginés, CC BY-SA 4.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Robert_Earl_Davis.png" } },
  'houston': { src: i_houston, alt: "The downtown Houston skyline, 2009", credit: { label: "Image: Hequals2henry, CC BY-SA 3.0, via Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/File:Downtown_Houston_Skyline;_2009.jpg" } },
};
