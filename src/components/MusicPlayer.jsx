import { signal, $, If, For, watch } from 'refui'

export const MusicPlayer = () => {
  const songs = signal([])
  const currentSongIndex = signal(-1)
  const isPlaying = signal(false)
  const currentTime = signal(0)
  const duration = signal(0)
  const volume = signal(0.8)
  const isShuffle = signal(false)
  const repeatMode = signal(0)

  let audioElement = null

  const currentSong = $(() => {
    const idx = currentSongIndex.value
    const songList = songs.value
    return idx >= 0 && idx < songList.length ? songList[idx] : null
  })

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return '0:00'
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const selectFolder = async () => {
    try {
      const dirHandle = await window.showDirectoryPicker()
      const audioFiles = []

      for await (const entry of dirHandle.values()) {
        if (entry.kind === 'file') {
          const file = await entry.getFile()
          if (file.type.startsWith('audio/') ||
              /\.(mp3|wav|ogg|flac|m4a|aac|wma)$/i.test(file.name)) {
            const url = URL.createObjectURL(file)
            audioFiles.push({
              name: file.name.replace(/\.[^/.]+$/, ''),
              file: file,
              url: url
            })
          }
        }
      }

      if (audioFiles.length > 0) {
        songs.value = audioFiles
        playSong(0)
      }
    } catch (err) {
      console.log('Cancelled:', err)
    }
  }

  const playSong = (index) => {
    const songList = songs.value
    if (index < 0 || index >= songList.length) return

    currentSongIndex.value = index
    const song = songList[index]

    if (audioElement && song) {
      audioElement.src = song.url
      audioElement.play().then(() => {
        isPlaying.value = true
      }).catch(err => {
        console.log('Play failed:', err)
      })
    }
  }

  const togglePlay = () => {
    if (!audioElement || !currentSong.value) return

    if (isPlaying.value) {
      audioElement.pause()
      isPlaying.value = false
    } else {
      audioElement.play().then(() => {
        isPlaying.value = true
      }).catch(err => {
        console.log('Play failed:', err)
      })
    }
  }

  const prevSong = () => {
    if (songs.value.length === 0) return
    if (audioElement && currentTime.value > 3) {
      audioElement.currentTime = 0
      return
    }
    const newIndex = currentSongIndex.value - 1
    playSong(newIndex < 0 ? songs.value.length - 1 : newIndex)
  }

  const nextSong = () => {
    if (songs.value.length === 0) return
    let newIndex
    if (isShuffle.value) {
      newIndex = Math.floor(Math.random() * songs.value.length)
    } else {
      newIndex = currentSongIndex.value + 1
      if (newIndex >= songs.value.length) newIndex = 0
    }
    playSong(newIndex)
  }

  const handleEnded = () => {
    if (repeatMode.value === 2) {
      if (audioElement) {
        audioElement.currentTime = 0
        audioElement.play()
      }
    } else if (repeatMode.value === 1 || currentSongIndex.value < songs.value.length - 1) {
      nextSong()
    } else {
      isPlaying.value = false
    }
  }

  const seek = (e) => {
    if (!audioElement || !duration.value) return
    const rect = e.currentTarget.getBoundingClientRect()
    const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    audioElement.currentTime = percent * duration.value
  }

  const changeVolume = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    volume.value = percent
    if (audioElement) {
      audioElement.volume = percent
    }
  }

  const setupAudio = (el) => {
    audioElement = el
    el.volume = volume.value

    el.addEventListener('timeupdate', () => {
      currentTime.value = el.currentTime
      if (el.duration && !isNaN(el.duration)) {
        duration.value = el.duration
      }
    })

    el.addEventListener('loadedmetadata', () => {
      if (el.duration && !isNaN(el.duration)) {
        duration.value = el.duration
      }
    })

    el.addEventListener('durationchange', () => {
      if (el.duration && !isNaN(el.duration)) {
        duration.value = el.duration
      }
    })

    el.addEventListener('ended', handleEnded)

    el.addEventListener('play', () => {
      isPlaying.value = true
    })

    el.addEventListener('pause', () => {
      isPlaying.value = false
    })
  }

  const toggleShuffle = () => {
    isShuffle.value = !isShuffle.value
  }

  const toggleRepeat = () => {
    repeatMode.value = (repeatMode.value + 1) % 3
  }

  return (
    <div class="player">
      <audio $ref={setupAudio} />

      <div class="player-bg"></div>

      <div class="player-main">
        <div class="top-bar">
          <div class="logo">Melody</div>
          <button class="btn-open" on:click={selectFolder}>
            <span class="icon icon-folder"></span>
            Open Music
          </button>
        </div>

        <div class="now-playing-section">
          <div class="artwork">
            <div class="artwork-inner">
              <If condition={currentSong}>
                {() => (
                  <div class={$(() => `vinyl ${isPlaying.value ? 'spinning' : ''}`)}>
                    <div class="vinyl-label"></div>
                  </div>
                )}
                {() => (
                  <div class="artwork-placeholder">
                    <span class="icon icon-music-large"></span>
                  </div>
                )}
              </If>
            </div>
          </div>

          <div class="track-info">
            <div class="track-title">{$(() => currentSong.value?.name || 'Select a folder')}</div>
            <div class="track-artist">{$(() => currentSong.value ? 'Unknown Artist' : 'to start playing')}</div>
          </div>
        </div>

        <div class="progress-container">
          <div class="progress-bar" on:click={seek}>
            <div class="progress-track">
              <div class="progress-fill" style={$(() => `width: ${(currentTime.value / duration.value * 100) || 0}%`)}></div>
            </div>
            <div class="progress-thumb" style={$(() => `left: ${(currentTime.value / duration.value * 100) || 0}%`)}></div>
          </div>
          <div class="time-display">
            <span>{$(() => formatTime(currentTime.value))}</span>
            <span>{$(() => formatTime(duration.value))}</span>
          </div>
        </div>

        <div class="controls">
          <button class={$(() => `btn-control btn-shuffle ${isShuffle.value ? 'active' : ''}`)} on:click={toggleShuffle}>
            <span class="icon icon-shuffle"></span>
          </button>

          <button class="btn-control btn-prev" on:click={prevSong}>
            <span class="icon icon-prev"></span>
          </button>

          <button class="btn-play" on:click={togglePlay}>
            <If condition={isPlaying}>
              {() => <span class="icon icon-pause"></span>}
              {() => <span class="icon icon-play"></span>}
            </If>
          </button>

          <button class="btn-control btn-next" on:click={nextSong}>
            <span class="icon icon-next"></span>
          </button>

          <button class={$(() => `btn-control btn-repeat ${repeatMode.value > 0 ? 'active' : ''}`)} on:click={toggleRepeat}>
            <span class={$(() => repeatMode.value === 2 ? 'icon icon-repeat-one' : 'icon icon-repeat')}></span>
          </button>
        </div>

        <div class="volume-section">
          <span class="icon icon-volume-low"></span>
          <div class="volume-bar" on:click={changeVolume}>
            <div class="volume-track">
              <div class="volume-fill" style={$(() => `width: ${volume.value * 100}%`)}></div>
            </div>
            <div class="volume-thumb" style={$(() => `left: ${volume.value * 100}%`)}></div>
          </div>
          <span class="icon icon-volume-high"></span>
        </div>
      </div>

      <div class="playlist-section">
        <div class="playlist-header">
          <h2>Playlist</h2>
          <span class="track-count">{$(() => `${songs.value.length} tracks`)}</span>
        </div>

        <div class="playlist-list">
          <If condition={$(() => songs.value.length > 0)}>
            {() => (
              <For entries={songs} indexed={true}>
                {({ item, index }) => (
                  <div
                    class={$(() => `playlist-item ${index.value === currentSongIndex.value ? 'active' : ''}`)}
                    on:click={() => playSong(index.value)}
                  >
                    <div class="item-index">
                      <If condition={$(() => index.value === currentSongIndex.value && isPlaying.value)}>
                        {() => (
                          <div class="eq-bars">
                            <span></span><span></span><span></span><span></span>
                          </div>
                        )}
                        {() => <span>{$(() => index.value + 1)}</span>}
                      </If>
                    </div>
                    <div class="item-info">
                      <div class="item-title">{item.name}</div>
                      <div class="item-artist">Unknown Artist</div>
                    </div>
                    <div class="item-duration">--:--</div>
                  </div>
                )}
              </For>
            )}
            {() => (
              <div class="empty-state">
                <span class="icon icon-music-huge"></span>
                <p>No music yet</p>
                <span>Click "Open Music" to select a folder</span>
              </div>
            )}
          </If>
        </div>
      </div>
    </div>
  )
}
