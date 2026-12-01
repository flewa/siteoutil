/**
 * Composant d'interface de chaque outil « live », par id du registre.
 * Chaque composant embarque son propre <script> : Astro ne l'insère que sur la page qui l'affiche
 * (vérifié après chaque build par scripts/check-build.mjs).
 */
import CpsTestTool from './cps-test/CpsTestTool.astro';
import DeadPixelTool from './dead-pixel-test/DeadPixelTool.astro';
import FancyTextTool from './fancy-text-generator/FancyTextTool.astro';
import FreeCellTool from './freecell/FreeCellTool.astro';
import Game2048Tool from './game-2048/Game2048Tool.astro';
import GamepadTestTool from './gamepad-test/GamepadTestTool.astro';
import ImageConverterTool from './image-converter/ImageConverterTool.astro';
import ImageResizerTool from './image-resizer/ImageResizerTool.astro';
import KeyboardTestTool from './keyboard-test/KeyboardTestTool.astro';
import MahjongTool from './mahjong-solitaire/MahjongTool.astro';
import MicTestTool from './mic-test/MicTestTool.astro';
import PianoTool from './virtual-piano/PianoTool.astro';
import QrCodeTool from './qr-code/QrCodeTool.astro';
import ReactionTimeTool from './reaction-time-test/ReactionTimeTool.astro';
import SudokuTool from './sudoku/SudokuTool.astro';
import TypingTestTool from './typing-test/TypingTestTool.astro';
import WebcamTestTool from './webcam-test/WebcamTestTool.astro';
import WheelSpinnerTool from './wheel-spinner/WheelSpinnerTool.astro';
import WordCounterTool from './word-counter/WordCounterTool.astro';
import WordSearchTool from './word-search/WordSearchTool.astro';

export const TOOL_COMPONENTS: Record<string, (props: any) => any> = {
  'cps-test': CpsTestTool,
  'dead-pixel-test': DeadPixelTool,
  'fancy-text-generator': FancyTextTool,
  freecell: FreeCellTool,
  'game-2048': Game2048Tool,
  'gamepad-test': GamepadTestTool,
  'image-converter': ImageConverterTool,
  'image-resizer': ImageResizerTool,
  'keyboard-test': KeyboardTestTool,
  'mahjong-solitaire': MahjongTool,
  'mic-test': MicTestTool,
  'qr-code-generator': QrCodeTool,
  'virtual-piano': PianoTool,
  'reaction-time-test': ReactionTimeTool,
  sudoku: SudokuTool,
  'typing-test': TypingTestTool,
  'webcam-test': WebcamTestTool,
  'wheel-spinner': WheelSpinnerTool,
  'word-counter': WordCounterTool,
  'word-search': WordSearchTool,
};
