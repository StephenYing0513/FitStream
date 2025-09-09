import React, {FC, useState, useEffect, useRef} from 'react';
import {View, Text, FlatList} from 'react-native';
import {BroadcastModel} from '../../models/LiveStream/BroadcastModel';
import {Comment} from '../../models/LiveStream/ViewScreenModel';
import {styles} from '../../views/LiveStream/ViewScreenStyle';
import {CommentsObserver, CommentsState} from './Observers';

interface CommentsViewProps {
  broadcastModel: BroadcastModel;
}

const CommentsView: FC<CommentsViewProps> = ({broadcastModel}) => {
  const [state, setState] = useState<CommentsState>({
    comments: [...broadcastModel.comments]
  });
  const commentsListRef = useRef<FlatList<Comment>>(null);
  const observerRef = useRef<CommentsObserver | null>(null);

  const scrollToEnd = () => {
    commentsListRef.current?.scrollToEnd({animated: true});
  };

  // Set up the observer
  useEffect(() => {
    const observer = new CommentsObserver();
    observerRef.current = observer;
    
    // Initialize state with current model values
    setState(observer.getInitialState(broadcastModel));
    
    // Register with the model
    observer.registerComponent(
      broadcastModel,
      (newState) => setState(prev => ({...prev, ...newState})),
      scrollToEnd
    );

    return () => {
      observer.unregister();
      observerRef.current = null;
    };
  }, [broadcastModel]);

  return (
    <FlatList
      ref={commentsListRef}
      data={state.comments}
      keyExtractor={item => item.id}
      renderItem={({item}) => (
        <View style={styles.commentItem}>
          <View style={styles.commentBubble}>
            <Text style={styles.commentUsername}>{item.username}</Text>
            <Text style={styles.commentText}>{item.text}</Text>
          </View>
        </View>
      )}
      style={[
        styles.commentsList,
        {
          alignContent: 'flex-end',
          position: 'absolute',
          top: 300,
          width: '100%',
          height: '40%',
        },
      ]}
      contentContainerStyle={styles.commentsListContent}
    />
  );
};

export default CommentsView; 